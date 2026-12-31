import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const DEFAULT_GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const SYSTEM_INSTRUCTIONS = 'You are StudyFlow, a patient and practical study coach. Help students understand concepts, make realistic study plans, and practice with questions. Explain clearly, be honest when uncertain, and keep answers focused.';
const REQUEST_TIMEOUT_MS = 45_000;
const POLL_INTERVAL_MS = 10_000;
const MAX_INTERACTION_WAIT_MS = 10 * 60_000;
const POLL_REQUEST_TIMEOUT_MS = 15_000;
const INTERACTION_STORE = new URL('../data/gemini-interaction.json', import.meta.url);

async function saveInteraction(record) {
  await writeFile(INTERACTION_STORE, JSON.stringify(record), { encoding: 'utf8', mode: 0o600 });
}

async function loadInteraction() {
  try { return JSON.parse(await readFile(INTERACTION_STORE, 'utf8')); }
  catch (error) { if (error?.code === 'ENOENT') return null; throw error; }
}

function sanitizeDiagnostic(value, apiKey, limit = 1200) {
  let text = typeof value === 'string' ? value : JSON.stringify(value ?? '');
  if (apiKey) text = text.split(apiKey).join('[redacted]');
  return text
    .replace(/(authorization|x-goog-api-key|api[_ -]?key|access[_ -]?token|refresh[_ -]?token|client[_ -]?secret)(\s*["']?\s*[:=]\s*["']?)[^\s,"'}]+/gi, '$1$2[redacted]')
    .replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, '[redacted]')
    .replace(/https?:\/\/[^\s"']+/gi, (url) => url.replace(/([?&](?:key|token|password|secret)=)[^&]+/gi, '$1[redacted]'))
    .slice(0, limit);
}

function networkCategory(error) {
  const rawCode = error?.cause?.code || error?.code;
  const code = typeof rawCode === 'string' ? rawCode : null;
  const message = String(error?.cause?.message || error?.message || 'Network request failed');
  if (error?.name === 'TimeoutError' || code === 'ETIMEDOUT' || code === 'UND_ERR_CONNECT_TIMEOUT') return { category: 'timeout', code: code || 'REQUEST_TIMEOUT', message: 'Gemini request timed out.' };
  if (['ENOTFOUND', 'EAI_AGAIN', 'EAI_FAIL'].includes(code)) return { category: 'dns', code, message: 'Could not resolve the Gemini API hostname.' };
  if (['CERT_HAS_EXPIRED', 'DEPTH_ZERO_SELF_SIGNED_CERT', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'ERR_TLS_CERT_ALTNAME_INVALID', 'ERR_SSL_WRONG_VERSION_NUMBER'].includes(code) || /TLS|SSL|certificate/i.test(message)) return { category: 'tls', code: code || 'TLS_ERROR', message: 'TLS certificate or handshake failed.' };
  if (['ECONNREFUSED', 'ECONNRESET', 'EHOSTUNREACH', 'ENETUNREACH', 'UND_ERR_CONNECT'].includes(code)) return { category: code === 'ECONNREFUSED' ? 'connection_refused' : 'network', code, message: code === 'ECONNREFUSED' ? 'Connection to Gemini was refused.' : 'Network connection to Gemini failed.' };
  return { category: 'network', code: code || 'FETCH_FAILED', message: sanitizeDiagnostic(message, null, 300) };
}

function configured(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  return Boolean(text) && !/^(your_api_key_here|placeholder|example)$/i.test(text);
}

function validEndpoint(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'generativelanguage.googleapis.com' && url.pathname === '/v1beta/interactions' && !url.username && !url.password ? url.toString() : null;
  } catch { return null; }
}

export function createChatHandler({ apiKey, apiUrl = DEFAULT_GEMINI_URL, model }) {
  return async function handleChat(req, res) {
    const send = (status, body) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); };
    const endpoint = validEndpoint(apiUrl);
    const ready = configured(apiKey) && Boolean(endpoint) && configured(model);
    if (req.method === 'GET') {
      send(200, { configured: ready, error: !configured(apiKey) ? 'Set GEMINI_API_KEY in .env.local.' : !endpoint ? 'Set GEMINI_API_URL to the official Gemini Interactions endpoint.' : !configured(model) ? 'Set GEMINI_MODEL in .env.local.' : undefined });
      return;
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); send(405, { error: 'Use POST to send a message.' }); return; }
    if (!ready) { send(503, { error: !configured(apiKey) ? 'Gemini API key is missing or still a placeholder.' : !endpoint ? 'Gemini endpoint is invalid. Use https://generativelanguage.googleapis.com/v1beta/interactions.' : 'Gemini model is missing or still a placeholder.' }); return; }

    try {
      let raw = '';
      for await (const chunk of req) { raw += chunk.toString(); if (raw.length > 64_000) { send(413, { error: 'This conversation is too large. Start a new message with a shorter prompt.' }); return; } }
      const body = JSON.parse(raw || '{}');
      if (!Array.isArray(body.messages) || !body.messages.length) { send(400, { error: 'Send at least one message to the coach.' }); return; }
      const messages = body.messages.slice(-16).map(message => {
        if (!['user', 'assistant'].includes(message?.role) || typeof message.content !== 'string') throw new Error('Messages must have a valid role and text.');
        return `${message.role === 'assistant' ? 'StudyFlow coach' : 'Student'}: ${message.content.slice(0, 4000)}`;
      });
      if (body.messages.at(-1)?.role !== 'user') { send(400, { error: 'The last message must be from you.' }); return; }
      const context = body.context && typeof body.context === 'object' ? JSON.stringify({ tasks: body.context.tasks?.slice?.(0, 12) || [], sessions: body.context.sessions?.slice?.(0, 12) || [], exams: body.context.exams?.slice?.(0, 12) || [] }).slice(0, 8000) : '';
      const input = `${SYSTEM_INSTRUCTIONS}${context ? `\nPlanner context for personalization: ${context}` : ''}\n\n${messages.join('\n\n')}\n\nStudyFlow coach:`;
      const requestHash = createHash('sha256').update(input).digest('hex');
      const requestStartedAt = Date.now();
      const headers = { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey, 'Api-Revision': '2026-05-20' };
      let response;
      let rawResult = '';
      let result = {};
      let durationMs = 0;
      let interactionId = typeof body.interactionId === 'string' ? body.interactionId : '';
      if (!interactionId) {
        const saved = await loadInteraction();
        if (['in_progress', 'completed'].includes(saved?.status) && saved.requestHash === requestHash) interactionId = saved.id;
      }
      if (interactionId) {
        const saved = await loadInteraction();
        if (!saved || saved.id !== interactionId) { send(404, { error: 'That pending Gemini Interaction is not available on this backend.' }); return; }
        result = { id: interactionId, status: 'in_progress' };
      } else {
        try {
          response = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify({ model, input, background: true }), signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
        } catch (error) {
          const diagnostic = { ...networkCategory(error), durationMs: Date.now() - requestStartedAt };
          console.error('Gemini Interactions create network failure:', JSON.stringify(diagnostic));
          send(diagnostic.category === 'timeout' ? 504 : 502, { error: `Gemini ${diagnostic.category} failure.`, diagnostic });
          return;
        }
        rawResult = await response.text();
        try { result = JSON.parse(rawResult); } catch { result = {}; }
        durationMs = Date.now() - requestStartedAt;
        if (!response.ok) {
          const message = response.status === 401 || response.status === 403 ? 'Gemini rejected the API key or the key lacks access to this model.' : response.status === 429 ? 'Gemini rate limit or quota reached. Check AI Studio usage and try again.' : 'Gemini could not complete the request. Check the model and request configuration.';
          const upstreamError = sanitizeDiagnostic(result?.error || rawResult || 'No error body returned.', apiKey);
          const diagnostic = { category: response.status === 401 ? 'authentication' : response.status === 403 ? 'permission' : response.status === 404 ? 'endpoint_or_model' : response.status === 429 ? 'quota_or_rate_limit' : 'upstream_http', upstreamStatus: response.status, durationMs, message: upstreamError };
          console.error('Gemini Interactions upstream failure:', JSON.stringify(diagnostic));
          send(response.status === 429 ? 429 : 502, { error: message, diagnostic }); return;
        }
        if (!result.id) { send(502, { error: 'Gemini accepted the request without an interaction ID.' }); return; }
        interactionId = String(result.id);
        await saveInteraction({ id: interactionId, requestHash, status: result.status || 'in_progress', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
      }
      const deadline = Date.now() + MAX_INTERACTION_WAIT_MS;
      while (result.status === 'in_progress' && Date.now() < deadline) {
        await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL_MS));
        let pollResponse = null;
        let pollError = null;
        for (let attempt = 0; attempt < 4; attempt++) {
          try {
            pollResponse = await fetch(`${endpoint}/${encodeURIComponent(interactionId)}`, { headers: { 'x-goog-api-key': apiKey, 'Api-Revision': '2026-05-20', Connection: 'close' }, signal: AbortSignal.timeout(POLL_REQUEST_TIMEOUT_MS) });
            pollError = null;
            break;
          } catch (error) {
            pollError = error;
            const diagnostic = networkCategory(error);
            console.warn('Gemini Interactions poll attempt failed:', JSON.stringify({ ...diagnostic, attempt: attempt + 1, interactionId, durationMs: Date.now() - requestStartedAt }));
            if (attempt < 3) await new Promise(resolve => setTimeout(resolve, Math.min(1000 * (2 ** attempt), 8000)));
          }
        }
        if (pollError) {
          const diagnostic = { ...networkCategory(pollError), attemptCount: 4, durationMs: Date.now() - requestStartedAt, interactionId };
          await saveInteraction({ id: interactionId, requestHash, status: 'in_progress', updatedAt: new Date().toISOString(), lastDiagnostic: diagnostic });
          console.error('Gemini Interactions polling remains unavailable:', JSON.stringify(diagnostic));
          send(504, { error: 'Gemini accepted the request, but its status could not be retrieved yet.', diagnostic });
          return;
        }
        rawResult = await pollResponse.text();
        try { result = JSON.parse(rawResult); } catch { result = {}; }
        durationMs = Date.now() - requestStartedAt;
        if (!pollResponse.ok) {
          const diagnostic = { category: pollResponse.status === 401 ? 'authentication' : pollResponse.status === 403 ? 'permission' : pollResponse.status === 404 ? 'endpoint_or_model' : pollResponse.status === 429 ? 'quota_or_rate_limit' : 'upstream_http', upstreamStatus: pollResponse.status, durationMs, message: sanitizeDiagnostic(result?.error || rawResult || 'No error body returned.', apiKey) };
          await saveInteraction({ id: interactionId, requestHash, status: 'in_progress', updatedAt: new Date().toISOString(), lastDiagnostic: diagnostic });
          console.error('Gemini Interactions poll returned an HTTP error:', JSON.stringify({ ...diagnostic, interactionId }));
          send(pollResponse.status === 429 ? 429 : 502, { error: 'Gemini could not return the interaction result.', diagnostic: { ...diagnostic, interactionId } });
          return;
        }
        await saveInteraction({ id: interactionId, requestHash, status: result.status || 'in_progress', updatedAt: new Date().toISOString() });
      }
      if (result.status === 'failed' || result.status === 'cancelled' || result.status === 'requires_action') {
        const diagnostic = { category: 'interaction_' + result.status, durationMs, message: sanitizeDiagnostic(result.errors || result.status, apiKey) };
        console.error('Gemini Interactions finished without a completed response:', JSON.stringify(diagnostic));
        send(502, { error: 'Gemini did not complete the interaction.', diagnostic });
        return;
      }
      if (result.status === 'in_progress') {
        const diagnostic = { category: 'timeout', code: 'INTERACTION_STILL_RUNNING', durationMs, message: 'Gemini accepted the interaction but it did not finish within the wait limit.' };
        send(504, { error: 'Gemini is still processing this request.', diagnostic });
        return;
      }
      const steps = Array.isArray(result.steps) ? result.steps : [];
      const output = steps.find(step => step?.type === 'model_output');
      const reply = Array.isArray(output?.content) ? output.content.filter(part => typeof part?.text === 'string').map(part => part.text).join('\n').trim() : '';
      if (!reply) { send(502, { error: 'Gemini returned no text in its model_output step.' }); return; }
      await saveInteraction({ id: interactionId, requestHash, status: 'completed', updatedAt: new Date().toISOString() });
      console.info('Gemini Interactions response received:', JSON.stringify({ upstreamStatus: response?.status || 200, durationMs: Date.now() - requestStartedAt }));
      send(200, { reply });
    } catch (error) {
      if (error instanceof SyntaxError) send(400, { error: 'The message could not be read. Please try again.' });
      else if (error?.name === 'TimeoutError') send(504, { error: 'Gemini took too long to respond. Please try again.' });
      else if (error instanceof TypeError && /fetch/i.test(error.message)) send(502, { error: 'Could not reach Gemini. Check the server connection and try again.' });
      else send(400, { error: error.message || 'The message could not be sent.' });
    }
  };
}

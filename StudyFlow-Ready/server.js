import http from 'node:http';
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createChatHandler } from './server/chat.js';
import { createDataHandler } from './server/data.js';

const root = path.dirname(fileURLToPath(import.meta.url));

function loadEnvironment(envFile) {
  if (!existsSync(envFile)) return;
  for (const line of readFileSync(envFile, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const entry = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (entry && !entry[1].startsWith('VITE_') && process.env[entry[1]] === undefined) {
      process.env[entry[1]] = entry[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
}

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

export function createStudyFlowServer(options = {}) {
  const envFile = options.envFile || path.join(root, '.env.local');
  loadEnvironment(envFile);
  const dist = options.distDirectory || path.join(root, 'dist');
  const chatHandler = createChatHandler({
    apiKey: process.env.GEMINI_API_KEY,
    apiUrl: process.env.GEMINI_API_URL || 'https://generativelanguage.googleapis.com/v1beta/interactions',
    model: process.env.GEMINI_MODEL,
  });
  const dataHandler = createDataHandler({
    filePath: options.dataFile || path.join(root, 'data', 'studyflow.db'),
  });

  return http.createServer(async (req, res) => {
    if (req.url?.split('?')[0] === '/api/chat') {
      await chatHandler(req, res);
      return;
    }
    if (req.url?.split('?')[0] === '/api/data') {
      await dataHandler(req, res);
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end('Method not allowed');
      return;
    }

    try {
      const pathname = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname);
      const candidate = path.resolve(dist, `.${pathname}`);
      const safe = candidate === dist || candidate.startsWith(`${dist}${path.sep}`);
      const file = safe ? candidate : path.join(dist, 'index.html');
      let data;
      let extension = path.extname(file);
      try {
        data = await readFile(file);
      } catch {
        data = await readFile(path.join(dist, 'index.html'));
        extension = '.html';
      }
      res.writeHead(200, {
        'Content-Type': contentTypes[extension] || 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(req.method === 'HEAD' ? undefined : data);
    } catch {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Could not serve the app. Run npm run build first.');
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createStudyFlowServer();
  const port = Number(process.env.PORT) || 4173;
  server.listen(port, '127.0.0.1', () => {
    console.log(`StudyFlow is running at http://127.0.0.1:${port}`);
  });
}

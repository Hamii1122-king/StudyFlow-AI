const API_BASE_URL = '/api';

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });
  } catch {
    throw new Error('Could not reach the StudyFlow server. Check your connection and try again.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
  return data;
}

export const api = {
  getChatStatus: () => request('/chat'),
  sendChat: payload => request('/chat', { method: 'POST', body: JSON.stringify(payload) }),
};

export default api;

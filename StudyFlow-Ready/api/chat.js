import { createChatHandler } from '../server/chat.js';

const handler = createChatHandler({
  apiKey: process.env.GEMINI_API_KEY,
  apiUrl: process.env.GEMINI_API_URL || 'https://generativelanguage.googleapis.com/v1beta/interactions',
  model: process.env.GEMINI_MODEL,
});

export default handler;

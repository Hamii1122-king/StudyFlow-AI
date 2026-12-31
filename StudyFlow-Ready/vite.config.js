import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { createChatHandler } from './server/chat.js';
import { createDataHandler } from './server/data.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, projectRoot, '');
  const apiKey = process.env.GEMINI_API_KEY || env.GEMINI_API_KEY || '';
  const apiUrl = process.env.GEMINI_API_URL || env.GEMINI_API_URL || 'https://generativelanguage.googleapis.com/v1beta/interactions';
  const model = process.env.GEMINI_MODEL || env.GEMINI_MODEL || '';

  return {
    root: projectRoot,
    server: {
      open: true,
    },
    plugins: [
      react(),
      {
        name: 'studyflow-ai-chat',
        configureServer(server) {
          server.middlewares.use('/api/chat', createChatHandler({ apiKey, apiUrl, model }));
          server.middlewares.use('/api/data', createDataHandler({ filePath: path.join(projectRoot, 'data', 'studyflow.db') }));
        },
      },
    ],
  };
});

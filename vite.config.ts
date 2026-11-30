import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { learningHandler } from './server/learningHttp.ts';

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), {
    name: 'promptly-learning-api',
    configureServer(server) {
      const handle = learningHandler(loadEnv(mode, import.meta.dirname, ''));
      server.middlewares.use(async (req, res, next) => { if (!(await handle(req, res))) next(); });
    },
  }],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
}));

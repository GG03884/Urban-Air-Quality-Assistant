import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { routes } from './server/handlers.js';

/**
 * Serves /api/ask and /api/actions from the Vite server. These endpoints talk
 * to the local Ollama model, so the browser never calls the model directly.
 */
function localApi(env) {
  const middleware = async (req, res, next) => {
    const path = req.url.split('?')[0];
    const handler = routes[path];
    if (!handler) return next();

    res.setHeader('Content-Type', 'application/json');
    if (req.method !== 'POST') {
      res.statusCode = 405;
      return res.end(JSON.stringify({ error: 'Method not allowed' }));
    }

    let raw = '';
    for await (const chunk of req) raw += chunk;
    let body = {};
    try {
      body = JSON.parse(raw || '{}');
    } catch {
      res.statusCode = 400;
      return res.end(JSON.stringify({ error: 'Invalid JSON' }));
    }

    const { status, data } = await handler(body, env);
    res.statusCode = status;
    res.end(JSON.stringify(data));
  };

  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig(({ mode }) => {
  // '' prefix loads OLLAMA_* for the server side only; the browser
  // only ever sees VITE_-prefixed variables.
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  return {
    plugins: [react(), tailwindcss(), localApi(env)],
  };
});

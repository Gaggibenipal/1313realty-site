import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { handler as ddfListingsHandler } from './netlify/functions/ddf-listings.js';

/**
 * Local dev middleware so `npm run dev` serves `/api/ddf-listings`
 * using the exact same Netlify Function handler with zero duplication.
 */
function netlifyDdfDevPlugin(mode) {
  return {
    name: 'netlify-ddf-dev-middleware',
    configureServer(server) {
      // Load ALL .env vars (including non-VITE server vars like CREA_DDF_USERNAME)
      const env = loadEnv(mode, process.cwd(), '');
      ['CREA_DDF_USERNAME', 'CREA_DDF_PASSWORD', 'DDF_MODE'].forEach((key) => {
        if (env[key] !== undefined) {
          process.env[key] = env[key];
        }
      });

      server.middlewares.use('/api/ddf-listings', async (req, res) => {
        try {
          const parsedUrl = new URL(req.url || '/', 'http://localhost');
          const queryStringParameters = Object.fromEntries(parsedUrl.searchParams.entries());
          const result = await ddfListingsHandler({
            httpMethod: req.method || 'GET',
            headers: req.headers || {},
            queryStringParameters,
          });
          res.statusCode = result.statusCode || 200;
          if (result.headers) {
            Object.entries(result.headers).forEach(([k, v]) => res.setHeader(k, v));
          }
          res.end(result.body || '');
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Local DDF handler error', message: err.message }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), netlifyDdfDevPlugin(mode)],
  server: {
    port: 5173,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
}));

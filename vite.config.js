import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import fs from 'node:fs';
import { applyAction, emptyState, normalize } from './api/_coupons-core.js';

const root = dirname(fileURLToPath(import.meta.url));

// Local stand-in for api/coupons.js so `npm run dev` works without Vercel:
// same rules, state kept in .data/coupons.json.
function devCouponsApi() {
  const file = resolve(root, '.data/coupons.json');
  const read = () => {
    try { return normalize(JSON.parse(fs.readFileSync(file, 'utf8'))); } catch { return emptyState(); }
  };
  const send = (res, status, data) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(data));
  };

  return {
    name: 'dev-coupons-api',
    configureServer(server) {
      server.middlewares.use('/api/coupons', async (req, res) => {
        if (req.method === 'GET') return send(res, 200, read());
        if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });
        let raw = '';
        for await (const chunk of req) raw += chunk;
        let body;
        try { body = JSON.parse(raw); } catch { return send(res, 400, { error: 'Bad request.' }); }
        const state = read();
        const result = applyAction(state, body);
        if (result.error) return send(res, result.status, { error: result.error, state });
        fs.mkdirSync(dirname(file), { recursive: true });
        fs.writeFileSync(file, JSON.stringify(result.state, null, 2));
        send(res, 200, result.state);
      });
    },
  };
}

export default defineConfig({
  plugins: [devCouponsApi()],
  build: {
    rolldownOptions: {
      input: {
        main: resolve(root, 'index.html'),
        arcade: resolve(root, 'arcade.html'),
      },
    },
  },
});

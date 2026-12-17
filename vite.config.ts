import { defineConfig, type Connect } from 'vite';
import react from '@vitejs/plugin-react';
import { campaign } from './api/campaign.js';

// Exercise the same fetch handler locally without loading server secrets into the client.
const campaignApi: Connect.NextHandleFunction = async (req, res, next) => {
  if (req.url?.split('?')[0] !== '/api/campaign') return next();
  try {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk);
    const input = new Request('http://' + req.headers.host + req.url, {
      method: req.method,
      headers: req.headers as HeadersInit,
      body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
    });
    const output = await campaign(input);
    res.writeHead(output.status, Object.fromEntries(output.headers));
    res.end(Buffer.from(await output.arrayBuffer()));
  } catch (error) {
    next(error);
  }
};
export default defineConfig({
  server: { watch: { ignored: ['**/.local-work/**'] } },
  plugins: [
    react(),
    {
      name: 'campaign-api',
      configureServer(server) {
        server.middlewares.use(campaignApi);
      },
      configurePreviewServer(server) {
        server.middlewares.use(campaignApi);
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          atlas: ['topojson-client', 'world-atlas/land-110m.json'],
        },
      },
    },
  },
});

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
  // These modules can first be requested long after the tab opened. Keep
  // the public entry points stable for the lifetime of the v1 player protocol.
  worker: { rollupOptions: { output: { entryFileNames: 'assets/ct-v1-worker.js' } } },
  build: {
    rollupOptions: {
      output: {
        chunkFileNames: ({ name }) =>
          ['player', 'personalize', 'session'].includes(name)
            ? 'assets/ct-v1-[name].js'
            : 'assets/[name]-[hash].js',
        // Late imports must never import the launching page in return.
        // Otherwise a previously open tab would try to mount React twice.
        manualChunks(id) {
          if (id.includes('/three/')) return 'three';
          if (id.includes('/topojson-client/') || id.includes('/world-atlas/')) return 'atlas';
          if (id.includes('commonjsHelpers') || id.includes('preload-helper')) return 'modules';
          if (
            /\/src\/(data\/campaignData|lib\/i18n|lib\/yacht\/(cameras|types|lines|timeline))\.ts$/.test(id)
          )
            return 'campaign';
        },
      },
    },
  },
});

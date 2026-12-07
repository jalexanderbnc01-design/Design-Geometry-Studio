import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createAiAgentRouter } from './server/aiAgentRoutes.ts';

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));

  app.use(express.json({ limit: '15mb' }));
  app.use('/api/ai-control', createAiAgentRouter());

  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`XELIME Design Geometry Studio V4 server listening on http://0.0.0.0:${port} (${isProd ? 'production' : 'dev'})`);
  });
}

startServer().catch(err => {
  console.error('Failed to start XELIME server:', err);
  process.exit(1);
});

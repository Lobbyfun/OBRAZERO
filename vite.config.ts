import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';
import { getOpenAiEnvConfig, handleOpenAiStructuredRequest } from './api/_lib/openaiProxy';

function readLocalEnvVar(name: string): string {
  const fromProcess = process.env[name]?.trim();
  if (fromProcess) return fromProcess;

  for (const file of ['.env.local', '.env']) {
    const fullPath = path.resolve(process.cwd(), file);
    if (!fs.existsSync(fullPath)) continue;
    try {
      const content = fs.readFileSync(fullPath, 'utf8');
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eqIdx = line.indexOf('=');
        if (eqIdx === -1) continue;
        if (line.slice(0, eqIdx).trim() !== name) continue;
        let v = line.slice(eqIdx + 1).trim();
        if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
          v = v.slice(1, -1).trim();
        }
        if (v) return v;
      }
    } catch {
      // Ignore unreadable env file
    }
  }
  return '';
}

function attachLocalAiMiddleware(middlewares: {
  use: (
    route: string,
    handler: (
      req: import('node:http').IncomingMessage,
      res: import('node:http').ServerResponse,
    ) => void,
  ) => void;
}) {
  middlewares.use('/api/ai/status', (_req, res) => {
    const cfg = getOpenAiEnvConfig(readLocalEnvVar);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(
      JSON.stringify({
        configured: cfg.configured,
        provider: cfg.provider,
        model: cfg.model,
      }),
    );
  });

  middlewares.use('/api/ai/structured', (req, res) => {
    void handleOpenAiStructuredRequest(req, res, readLocalEnvVar);
  });
}

function localAiProxyPlugin(): Plugin {
  return {
    name: 'obra-zero-ai-proxy',
    configureServer(server) {
      attachLocalAiMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachLocalAiMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localAiProxyPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  optimizeDeps: {
    include: ['pdfjs-dist'],
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          'firebase-core': ['firebase/app', 'firebase/auth', 'firebase/ai', 'firebase/app-check'],
          'firebase-firestore': ['firebase/firestore'],
          pdfjs: ['pdfjs-dist'],
          motion: ['gsap', 'lenis'],
          icons: ['lucide-react'],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});

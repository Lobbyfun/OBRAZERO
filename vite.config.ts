import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';

function readServerEnvVar(name: string): string {
  const fromProcess = process.env[name]?.trim();
  if (fromProcess) return fromProcess;

  const envFiles = ['.env.local', '.env'];
  for (const file of envFiles) {
    const fullPath = path.resolve(process.cwd(), file);
    if (!fs.existsSync(fullPath)) continue;
    try {
      const content = fs.readFileSync(fullPath, 'utf8');
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eqIdx = line.indexOf('=');
        if (eqIdx === -1) continue;
        const k = line.slice(0, eqIdx).trim();
        if (k !== name) continue;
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

function getOpenAiServerConfig(): { apiKey: string; model: string; configured: boolean } {
  const apiKey = readServerEnvVar('OPENAI_API_KEY');
  const model = readServerEnvVar('OPENAI_MODEL') || 'gpt-4o-mini';
  const isPlaceholder =
    !apiKey ||
    apiKey.startsWith('PON_AQUI') ||
    apiKey.startsWith('TU_API_KEY') ||
    apiKey === 'sk-...';
  return {
    apiKey: isPlaceholder ? '' : apiKey,
    model,
    configured: !isPlaceholder,
  };
}

function attachOpenAiMiddleware(middlewares: {
  use: (
    route: string,
    handler: (
      req: import('node:http').IncomingMessage,
      res: import('node:http').ServerResponse,
    ) => void,
  ) => void;
}) {
  middlewares.use('/api/ai/status', (_req, res) => {
    const cfg = getOpenAiServerConfig();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(
      JSON.stringify({
        configured: cfg.configured,
        provider: cfg.configured ? 'openai' : 'none',
        model: cfg.model,
      }),
    );
  });

  middlewares.use('/api/ai/structured', (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.end(JSON.stringify({ ok: false, code: 'NETWORK_OR_API', message: 'Método no permitido.' }));
      return;
    }

    const cfg = getOpenAiServerConfig();
    if (!cfg.configured) {
      res.statusCode = 200;
      res.end(
        JSON.stringify({
          ok: false,
          code: 'NOT_CONFIGURED',
          message: 'OPENAI_API_KEY no está configurada en .env.',
          retryable: false,
        }),
      );
      return;
    }

    const chunks: Buffer[] = [];
    let totalBytes = 0;
    const MAX_BYTES = 12 * 1024 * 1024;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes <= MAX_BYTES) {
        chunks.push(chunk);
      }
    });

    req.on('end', async () => {
      if (totalBytes > MAX_BYTES) {
        res.statusCode = 413;
        res.end(
          JSON.stringify({
            ok: false,
            code: 'NETWORK_OR_API',
            message: 'El archivo excede el tamaño máximo permitido por el proxy local (12 MB).',
            retryable: false,
          }),
        );
        return;
      }

      const startedAt = Date.now();
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
          systemInstruction?: string;
          parts?: Array<{
            text?: string;
            inlineData?: { mimeType?: string; data?: string };
          }>;
          schemaJson?: string;
        };

        const schemaGuidance = body.schemaJson
          ? `\n\nDebes responder EXCLUSIVAMENTE con un objeto JSON válido que cumpla estrictamente este esquema:\n${body.schemaJson}`
          : '\n\nDebes responder EXCLUSIVAMENTE con un objeto JSON válido.';

        const userContent: Array<
          | { type: 'text'; text: string }
          | { type: 'image_url'; image_url: { url: string; detail: 'auto' } }
        > = [];

        for (const part of body.parts ?? []) {
          if (typeof part.text === 'string' && part.text.trim()) {
            userContent.push({ type: 'text', text: part.text });
          } else if (
            part.inlineData?.data &&
            part.inlineData.mimeType &&
            part.inlineData.mimeType.startsWith('image/')
          ) {
            userContent.push({
              type: 'image_url',
              image_url: {
                url: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`,
                detail: 'auto',
              },
            });
          }
        }

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 35_000);

        try {
          const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            signal: controller.signal,
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${cfg.apiKey}`,
            },
            body: JSON.stringify({
              model: cfg.model,
              temperature: 0.1,
              response_format: { type: 'json_object' },
              messages: [
                {
                  role: 'system',
                  content: `${body.systemInstruction ?? 'Eres el asistente técnico de OBRA ZERO.'}${schemaGuidance}`,
                },
                {
                  role: 'user',
                  content:
                    userContent.length === 1 && userContent[0].type === 'text'
                      ? userContent[0].text
                      : userContent,
                },
              ],
            }),
          });

          const rawJson = (await upstream.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
            error?: { message?: string; code?: string };
          };

          if (!upstream.ok) {
            const errMsg = rawJson.error?.message ?? `HTTP ${upstream.status}`;
            const isRate = upstream.status === 429;
            res.statusCode = 200;
            res.end(
              JSON.stringify({
                ok: false,
                code: isRate ? 'QUOTA_OR_RATE_LIMIT' : 'NETWORK_OR_API',
                message: isRate
                  ? `OpenAI reportó límite de cuota o velocidad (429): ${errMsg}`
                  : `Error de OpenAI (${upstream.status}): ${errMsg}`,
                retryable: isRate || upstream.status >= 500,
              }),
            );
            return;
          }

          const text = rawJson.choices?.[0]?.message?.content?.trim() ?? '';
          if (!text) {
            res.statusCode = 200;
            res.end(
              JSON.stringify({
                ok: false,
                code: 'EMPTY_RESPONSE',
                message: 'OpenAI devolvió una respuesta vacía.',
                retryable: true,
              }),
            );
            return;
          }

          res.statusCode = 200;
          res.end(
            JSON.stringify({
              ok: true,
              text,
              model: cfg.model,
              durationMs: Date.now() - startedAt,
            }),
          );
        } finally {
          clearTimeout(timeout);
        }
      } catch (err) {
        const isAbort = err instanceof Error && err.name === 'AbortError';
        res.statusCode = 200;
        res.end(
          JSON.stringify({
            ok: false,
            code: isAbort ? 'TIMEOUT' : 'NETWORK_OR_API',
            message: isAbort
              ? 'La consulta a OpenAI excedió el tiempo límite (35 s).'
              : `No se pudo contactar a OpenAI: ${err instanceof Error ? err.message : String(err)}`,
            retryable: true,
          }),
        );
      }
    });
  });
}

function openaiProxyPlugin(): Plugin {
  return {
    name: 'obra-zero-openai-proxy',
    configureServer(server) {
      attachOpenAiMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachOpenAiMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), openaiProxyPlugin()],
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

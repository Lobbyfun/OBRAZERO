import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  type GenerationConfig,
  type Part,
} from 'firebase/ai';
import { getFirebaseApp, getGeminiModelName, isFirebaseConfigured } from '@/core/firebase/config';

export interface GeminiCallResult {
  ok: true;
  text: string;
  model: string;
  durationMs: number;
}

export interface GeminiCallError {
  ok: false;
  code: 'NOT_CONFIGURED' | 'TIMEOUT' | 'QUOTA_OR_RATE_LIMIT' | 'NETWORK_OR_API' | 'EMPTY_RESPONSE';
  message: string;
  retryable: boolean;
}

export function isAiLogicAvailable(): boolean {
  return isFirebaseConfigured();
}

const MAX_ATTEMPTS = 2;
const REQUEST_TIMEOUT_MS = 35_000;

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('TIMEOUT')), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function generateStructuredWithGemini(params: {
  systemInstruction: string;
  parts: Part[];
  responseSchema: GenerationConfig['responseSchema'];
}): Promise<GeminiCallResult | GeminiCallError> {
  const app = getFirebaseApp();
  if (!app) {
    return {
      ok: false,
      code: 'NOT_CONFIGURED',
      message:
        'Firebase AI Logic aún no está configurado en .env. Configura VITE_FIREBASE_* para ejecutar Gemini en vivo.',
      retryable: false,
    };
  }

  const modelName = getGeminiModelName();
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  const model = getGenerativeModel(ai, {
    model: modelName,
    systemInstruction: params.systemInstruction,
    generationConfig: {
      temperature: 0.1,
      responseMimeType: 'application/json',
      responseSchema: params.responseSchema,
    },
  });

  const startedAt = performance.now();

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const response = await withTimeout(model.generateContent(params.parts), REQUEST_TIMEOUT_MS);
      const text = response.response.text();
      if (!text || !text.trim()) {
        return {
          ok: false,
          code: 'EMPTY_RESPONSE',
          message: 'Gemini devolvió una respuesta vacía. Intenta nuevamente con un archivo más claro.',
          retryable: true,
        };
      }
      return {
        ok: true,
        text,
        model: modelName,
        durationMs: Math.round(performance.now() - startedAt),
      };
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : String(err);
      const isTimeout = rawMsg.includes('TIMEOUT');
      const isRateLimit =
        rawMsg.includes('429') ||
        rawMsg.toLowerCase().includes('quota') ||
        rawMsg.toLowerCase().includes('rate');

      if (attempt < MAX_ATTEMPTS && (isTimeout || isRateLimit || rawMsg.includes('503'))) {
        await new Promise((r) => setTimeout(r, 1200 * attempt));
        continue;
      }

      if (isTimeout) {
        return {
          ok: false,
          code: 'TIMEOUT',
          message: 'La consulta a Gemini excedió el tiempo límite (35 s). Conservamos tus datos para reintentar.',
          retryable: true,
        };
      }

      if (isRateLimit) {
        return {
          ok: false,
          code: 'QUOTA_OR_RATE_LIMIT',
          message:
            'Se alcanzó el límite temporal de cuota de Firebase AI Logic / Gemini. Espera unos segundos y reintenta.',
          retryable: true,
        };
      }

      return {
        ok: false,
        code: 'NETWORK_OR_API',
        message: `No se pudo completar el análisis con Gemini (${rawMsg}). Verifica que Firebase AI Logic esté habilitado en tu proyecto.`,
        retryable: true,
      };
    }
  }

  return {
    ok: false,
    code: 'NETWORK_OR_API',
    message: 'No se pudo contactar con Firebase AI Logic tras los reintentos permitidos.',
    retryable: true,
  };
}

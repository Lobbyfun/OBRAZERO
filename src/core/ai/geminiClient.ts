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

let openAiProxyStatus: {
  configured: boolean;
  provider: 'openai' | 'gemini' | 'none';
  model: string;
  checkedAt: number;
} = {
  configured: false,
  provider: 'none',
  model: 'gpt-4o-mini',
  checkedAt: 0,
};

/**
 * Consulta al proxy de servidor (/api/ai/status) si existe OPENAI_API_KEY o GEMINI_API_KEY,
 * sin exponer jamás la clave secreta en el navegador.
 */
export async function probeOpenAiProxy(force = false): Promise<boolean> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return false;
  }

  const now = Date.now();
  if (!force && now - openAiProxyStatus.checkedAt < 4000) {
    return openAiProxyStatus.configured;
  }

  try {
    const res = await fetch('/api/ai/status', { cache: 'no-store' });
    if (!res.ok) {
      openAiProxyStatus = { configured: false, provider: 'none', model: 'gpt-4o-mini', checkedAt: now };
      return false;
    }
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      openAiProxyStatus = { configured: false, provider: 'none', model: 'gpt-4o-mini', checkedAt: now };
      return false;
    }
    const data = (await res.json()) as {
      configured?: boolean;
      provider?: 'openai' | 'gemini' | 'none';
      model?: string;
    };
    openAiProxyStatus = {
      configured: Boolean(data.configured),
      provider: data.provider ?? 'none',
      model: data.model || 'gpt-4o-mini',
      checkedAt: now,
    };
    return openAiProxyStatus.configured;
  } catch {
    openAiProxyStatus = { configured: false, provider: 'none', model: 'gpt-4o-mini', checkedAt: now };
    return false;
  }
}

export function isAiLogicAvailable(): boolean {
  return openAiProxyStatus.configured || isFirebaseConfigured();
}

export function getActiveAiModelName(): string {
  if (openAiProxyStatus.configured) {
    const prefix = openAiProxyStatus.provider === 'gemini' ? 'Gemini' : 'OpenAI';
    return `${prefix} ${openAiProxyStatus.model}`;
  }
  return getGeminiModelName();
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

function serializeSchemaForPrompt(schema: GenerationConfig['responseSchema']): string {
  if (!schema) return '';
  try {
    return JSON.stringify(schema, null, 2);
  } catch {
    return '';
  }
}

async function callOpenAiViaProxy(params: {
  systemInstruction: string;
  parts: Part[];
  responseSchema: GenerationConfig['responseSchema'];
}): Promise<GeminiCallResult | GeminiCallError> {
  const schemaJson = serializeSchemaForPrompt(params.responseSchema);

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const res = await withTimeout(
        fetch('/api/ai/structured', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: params.systemInstruction,
            parts: params.parts,
            schemaJson,
          }),
        }),
        REQUEST_TIMEOUT_MS,
      );

      if (!res.ok) {
        if (attempt < MAX_ATTEMPTS && res.status >= 500) {
          await new Promise((r) => setTimeout(r, 1000 * attempt));
          continue;
        }
        return {
          ok: false,
          code: 'NETWORK_OR_API',
          message: `El proxy de OpenAI respondió con HTTP ${res.status}.`,
          retryable: res.status >= 500,
        };
      }

      const payload = (await res.json()) as GeminiCallResult | GeminiCallError;
      if (!payload.ok && payload.retryable && attempt < MAX_ATTEMPTS) {
        await new Promise((r) => setTimeout(r, 1200 * attempt));
        continue;
      }
      return payload;
    } catch (err) {
      const isTimeout = err instanceof Error && err.message.includes('TIMEOUT');
      if (attempt < MAX_ATTEMPTS && isTimeout) {
        await new Promise((r) => setTimeout(r, 1000 * attempt));
        continue;
      }
      return {
        ok: false,
        code: isTimeout ? 'TIMEOUT' : 'NETWORK_OR_API',
        message: isTimeout
          ? 'La consulta a OpenAI excedió el tiempo límite (35 s).'
          : `No se pudo conectar con el proxy de OpenAI (${err instanceof Error ? err.message : String(err)}).`,
        retryable: true,
      };
    }
  }

  return {
    ok: false,
    code: 'NETWORK_OR_API',
    message: 'No se pudo contactar a OpenAI tras los reintentos permitidos.',
    retryable: true,
  };
}

export async function generateStructuredWithGemini(params: {
  systemInstruction: string;
  parts: Part[];
  responseSchema: GenerationConfig['responseSchema'];
}): Promise<GeminiCallResult | GeminiCallError> {
  // 1. Prefer server-side OpenAI proxy when OPENAI_API_KEY is configured in .env
  const hasOpenAi = await probeOpenAiProxy();
  if (hasOpenAi) {
    return callOpenAiViaProxy(params);
  }

  // 2. Fallback to Firebase AI Logic (Gemini) when VITE_FIREBASE_* is configured
  const app = getFirebaseApp();
  if (!app) {
    return {
      ok: false,
      code: 'NOT_CONFIGURED',
      message:
        'IA generativa aún no configurada en .env. Agrega OPENAI_API_KEY (o VITE_FIREBASE_*) en .env para activar respuestas en vivo.',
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
          message: 'El modelo devolvió una respuesta vacía. Intenta nuevamente con un archivo más claro.',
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
          message: 'La consulta a IA excedió el tiempo límite (35 s). Conservamos tus datos para reintentar.',
          retryable: true,
        };
      }

      if (isRateLimit) {
        return {
          ok: false,
          code: 'QUOTA_OR_RATE_LIMIT',
          message:
            'Se alcanzó el límite temporal de cuota de la API. Espera unos segundos y reintenta.',
          retryable: true,
        };
      }

      return {
        ok: false,
        code: 'NETWORK_OR_API',
        message: `No se pudo completar el análisis con IA (${rawMsg}).`,
        retryable: true,
      };
    }
  }

  return {
    ok: false,
    code: 'NETWORK_OR_API',
    message: 'No se pudo contactar con el motor de IA tras los reintentos permitidos.',
    retryable: true,
  };
}

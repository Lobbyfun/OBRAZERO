import type { IncomingMessage, ServerResponse } from 'node:http';

export interface AiProxyPart {
  text?: string;
  inlineData?: { mimeType?: string; data?: string };
}

export interface OpenAiProxyRequestBody {
  systemInstruction?: string;
  parts?: AiProxyPart[];
  schemaJson?: string;
}

export type DetectedAiProvider = 'openai' | 'gemini-aistudio' | 'gemini-vertex' | 'none';

export interface ServerAiConfig {
  openaiKey: string;
  openaiModel: string;
  geminiKey: string;
  geminiKind: 'aistudio' | 'vertex' | 'none';
  geminiModel: string;
  configured: boolean;
  provider: 'openai' | 'gemini' | 'none';
  model: string;
}

const MAX_BODY_BYTES = 12 * 1024 * 1024;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 25;
const ipHits = new Map<string, { count: number; resetAt: number }>();

function cleanSecret(raw: string | undefined): string {
  const v = (raw ?? '').trim();
  if (!v || v.startsWith('PON_AQUI') || v.startsWith('TU_API_KEY') || v === 'sk-...') {
    return '';
  }
  return v;
}

function isGeminiKeyFormat(key: string): 'vertex' | 'aistudio' | null {
  if (key.startsWith('AQ.')) return 'vertex';
  if (key.startsWith('AIza')) return 'aistudio';
  return null;
}

export function getOpenAiEnvConfig(
  reader: (name: string) => string = (name) => process.env[name] ?? '',
): ServerAiConfig {
  const rawOpenAi = cleanSecret(reader('OPENAI_API_KEY'));
  const rawGemini = cleanSecret(reader('GEMINI_API_KEY'));

  // Smart auto-detection: if a Gemini/Vertex key (AQ. or AIza) was pasted under OPENAI_API_KEY, route it to Gemini!
  const misplacedGeminiKind = rawOpenAi ? isGeminiKeyFormat(rawOpenAi) : null;
  const openaiKey = misplacedGeminiKind ? '' : rawOpenAi;
  const geminiKey = rawGemini || (misplacedGeminiKind ? rawOpenAi : '');
  const geminiKind: 'aistudio' | 'vertex' | 'none' = geminiKey
    ? (isGeminiKeyFormat(geminiKey) ?? 'aistudio')
    : 'none';

  const rawOpenAiModel = reader('OPENAI_MODEL').trim();
  const openaiModel =
    rawOpenAiModel && !rawOpenAiModel.startsWith('gemini') ? rawOpenAiModel : 'gpt-4o-mini';

  const rawGeminiModel = reader('GEMINI_MODEL').trim();
  const geminiModel =
    rawGeminiModel && rawGeminiModel.startsWith('gemini')
      ? rawGeminiModel
      : rawOpenAiModel.startsWith('gemini')
        ? rawOpenAiModel
        : 'gemini-3.5-flash-lite';

  if (openaiKey) {
    return {
      openaiKey,
      openaiModel,
      geminiKey,
      geminiKind,
      geminiModel,
      configured: true,
      provider: 'openai',
      model: openaiModel,
    };
  }
  if (geminiKey) {
    return {
      openaiKey: '',
      openaiModel,
      geminiKey,
      geminiKind,
      geminiModel,
      configured: true,
      provider: 'gemini',
      model: geminiModel,
    };
  }
  return {
    openaiKey: '',
    openaiModel,
    geminiKey: '',
    geminiKind: 'none',
    geminiModel,
    configured: false,
    provider: 'none',
    model: geminiModel,
  };
}

function checkRateLimit(req: IncomingMessage): boolean {
  const forwarded = req.headers['x-forwarded-for'];
  const ip =
    (typeof forwarded === 'string' ? forwarded.split(',')[0]?.trim() : undefined) ||
    req.socket?.remoteAddress ||
    'unknown';

  const now = Date.now();
  const entry = ipHits.get(ip);
  if (!entry || now > entry.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX_REQUESTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

async function readJsonBody(req: IncomingMessage): Promise<OpenAiProxyRequestBody> {
  const vercelReq = req as IncomingMessage & { body?: unknown };
  if (vercelReq.body && typeof vercelReq.body === 'object') {
    return vercelReq.body as OpenAiProxyRequestBody;
  }
  if (typeof vercelReq.body === 'string') {
    return JSON.parse(vercelReq.body) as OpenAiProxyRequestBody;
  }

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes <= MAX_BODY_BYTES) {
        chunks.push(chunk);
      }
    });

    req.on('end', () => {
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')) as OpenAiProxyRequestBody);
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });

    req.on('error', reject);
  });
}

type ProviderResponse =
  | { ok: true; text: string; model: string; durationMs: number }
  | {
      ok: false;
      code: 'NOT_CONFIGURED' | 'TIMEOUT' | 'QUOTA_OR_RATE_LIMIT' | 'NETWORK_OR_API' | 'EMPTY_RESPONSE';
      message: string;
      retryable: boolean;
    };

async function invokeOpenAi(
  cfg: ServerAiConfig,
  body: OpenAiProxyRequestBody,
): Promise<ProviderResponse> {
  const startedAt = Date.now();
  const schemaGuidance = body.schemaJson
    ? `\n\nDebes responder EXCLUSIVAMENTE con un objeto JSON válido que cumpla exactamente este esquema y nombres de campos:\n${body.schemaJson}`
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
        Authorization: `Bearer ${cfg.openaiKey}`,
      },
      body: JSON.stringify({
        model: cfg.openaiModel,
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
      error?: { message?: string };
    };

    if (!upstream.ok) {
      const errMsg = rawJson.error?.message ?? `HTTP ${upstream.status}`;
      const isRate = upstream.status === 429;
      return {
        ok: false,
        code: isRate ? 'QUOTA_OR_RATE_LIMIT' : 'NETWORK_OR_API',
        message: isRate
          ? `OpenAI reportó límite de cuota o saldo (429): ${errMsg}`
          : `Error de OpenAI (${upstream.status}): ${errMsg}`,
        retryable: isRate || upstream.status >= 500,
      };
    }

    const text = rawJson.choices?.[0]?.message?.content?.trim() ?? '';
    if (!text) {
      return {
        ok: false,
        code: 'EMPTY_RESPONSE',
        message: 'OpenAI devolvió una respuesta vacía.',
        retryable: true,
      };
    }

    return { ok: true, text, model: cfg.openaiModel, durationMs: Date.now() - startedAt };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      code: isAbort ? 'TIMEOUT' : 'NETWORK_OR_API',
      message: isAbort
        ? 'La consulta a OpenAI excedió el tiempo límite (35 s).'
        : `No se pudo contactar a OpenAI: ${err instanceof Error ? err.message : String(err)}`,
      retryable: true,
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function invokeGeminiDirect(
  cfg: ServerAiConfig,
  body: OpenAiProxyRequestBody,
): Promise<ProviderResponse> {
  const startedAt = Date.now();
  const schemaGuidance = body.schemaJson
    ? `\n\nDebes responder EXCLUSIVAMENTE con un objeto JSON válido que cumpla exactamente este esquema:\n${body.schemaJson}`
    : '\n\nDebes responder EXCLUSIVAMENTE con un objeto JSON válido.';

  const systemText = `${body.systemInstruction ?? 'Eres el asistente técnico de OBRA ZERO.'}${schemaGuidance}`;

  const buildAttempt = (target: 'vertex' | 'aistudio', modelId: string) => {
    const endpoint =
      target === 'vertex'
        ? `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(modelId)}:generateContent`
        : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent`;

    type GeminiPart =
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
      | { inline_data: { mime_type: string; data: string } };

    const userParts = (body.parts ?? []).flatMap((part): GeminiPart[] => {
      if (typeof part.text === 'string' && part.text.trim()) {
        return [{ text: part.text }];
      }
      if (part.inlineData?.data && part.inlineData.mimeType) {
        return target === 'vertex'
          ? [
              {
                inlineData: {
                  mimeType: part.inlineData.mimeType,
                  data: part.inlineData.data,
                },
              },
            ]
          : [
              {
                inline_data: {
                  mime_type: part.inlineData.mimeType,
                  data: part.inlineData.data,
                },
              },
            ];
      }
      return [];
    });

    const payload =
      target === 'vertex'
        ? {
            systemInstruction: { role: 'system', parts: [{ text: systemText }] },
            contents: [{ role: 'user', parts: userParts }],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: 'application/json',
            },
          }
        : {
            system_instruction: { parts: [{ text: systemText }] },
            contents: [{ role: 'user', parts: userParts }],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: 'application/json',
            },
          };

    return { endpoint, payload };
  };

  // Prefer generativelanguage.googleapis.com first (works out-of-the-box without GCP IAM enablement)
  const targets: Array<'aistudio' | 'vertex'> = ['aistudio', 'vertex'];
  const candidateModels = Array.from(
    new Set([cfg.geminiModel, 'gemini-3.5-flash-lite', 'gemini-3-flash-preview', 'gemini-2.5-flash']),
  );

  let lastErrorMsg = 'No se pudo completar la consulta con Gemini.';
  let lastStatus = 500;

  for (const target of targets) {
    for (const modelId of candidateModels) {
      const { endpoint, payload } = buildAttempt(target, modelId);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 35_000);
      try {
        const upstream = await fetch(endpoint, {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': cfg.geminiKey,
          },
          body: JSON.stringify(payload),
        });

        const rawJson = (await upstream.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          error?: { message?: string };
        };

        if (!upstream.ok) {
          lastStatus = upstream.status;
          lastErrorMsg = rawJson.error?.message ?? `HTTP ${upstream.status}`;
          // If 404 model unavailable on this surface, try next candidate model; if 403/400 surface disabled, break to next target
          if (upstream.status === 404) {
            continue;
          }
          break;
        }

        const text = rawJson.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
        if (!text) {
          return {
            ok: false,
            code: 'EMPTY_RESPONSE',
            message: 'Gemini devolvió una respuesta vacía.',
            retryable: true,
          };
        }

        return { ok: true, text, model: modelId, durationMs: Date.now() - startedAt };
      } catch (err) {
        const isAbort = err instanceof Error && err.name === 'AbortError';
        if (isAbort) {
          return {
            ok: false,
            code: 'TIMEOUT',
            message: 'La consulta a Gemini excedió el tiempo límite (35 s).',
            retryable: true,
          };
        }
        lastErrorMsg = err instanceof Error ? err.message : String(err);
        break;
      } finally {
        clearTimeout(timeout);
      }
    }
  }

  const isRate = lastStatus === 429;
  return {
    ok: false,
    code: isRate ? 'QUOTA_OR_RATE_LIMIT' : 'NETWORK_OR_API',
    message: isRate
      ? `Gemini reportó límite temporal de cuota (429): ${lastErrorMsg}`
      : `Error de Gemini (${lastStatus}): ${lastErrorMsg}`,
    retryable: isRate || lastStatus >= 500,
  };
}

export async function handleOpenAiStructuredRequest(
  req: IncomingMessage,
  res: ServerResponse,
  envReader?: (name: string) => string,
): Promise<void> {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(
      JSON.stringify({
        ok: false,
        code: 'NETWORK_OR_API',
        message: 'Método no permitido. Usa POST.',
        retryable: false,
      }),
    );
    return;
  }

  const cfg = getOpenAiEnvConfig(envReader);
  if (!cfg.configured) {
    res.statusCode = 200;
    res.end(
      JSON.stringify({
        ok: false,
        code: 'NOT_CONFIGURED',
        message: 'Configura GEMINI_API_KEY o OPENAI_API_KEY en el servidor.',
        retryable: false,
      }),
    );
    return;
  }

  if (!checkRateLimit(req)) {
    res.statusCode = 200;
    res.end(
      JSON.stringify({
        ok: false,
        code: 'QUOTA_OR_RATE_LIMIT',
        message: 'Demasiadas consultas seguidas desde tu conexión. Espera unos segundos y reintenta.',
        retryable: true,
      }),
    );
    return;
  }

  let body: OpenAiProxyRequestBody;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const isTooLarge = err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE';
    res.statusCode = isTooLarge ? 413 : 400;
    res.end(
      JSON.stringify({
        ok: false,
        code: 'NETWORK_OR_API',
        message: isTooLarge
          ? 'El archivo excede el tamaño máximo permitido (12 MB).'
          : 'Cuerpo JSON inválido en la solicitud.',
        retryable: false,
      }),
    );
    return;
  }

  let result: ProviderResponse;
  if (cfg.openaiKey) {
    result = await invokeOpenAi(cfg, body);
    if (!result.ok && cfg.geminiKey) {
      result = await invokeGeminiDirect(cfg, body);
    }
  } else {
    result = await invokeGeminiDirect(cfg, body);
  }

  res.statusCode = 200;
  res.end(JSON.stringify(result));
}

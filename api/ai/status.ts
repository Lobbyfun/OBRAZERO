import type { IncomingMessage, ServerResponse } from 'node:http';
import { getOpenAiEnvConfig } from '../_lib/openaiProxy.js';

export default function handler(_req: IncomingMessage, res: ServerResponse): void {
  const cfg = getOpenAiEnvConfig();
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.statusCode = 200;
  res.end(
    JSON.stringify({
      configured: cfg.configured,
      provider: cfg.provider,
      model: cfg.model,
    }),
  );
}

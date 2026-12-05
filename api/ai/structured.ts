import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleOpenAiStructuredRequest } from '../_lib/openaiProxy.js';

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  await handleOpenAiStructuredRequest(req, res);
}

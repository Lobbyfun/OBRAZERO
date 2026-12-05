import { z } from 'zod';

export const CanonicalUnitSchema = z.enum([
  'und',
  'm2',
  'm3',
  'ml',
  'kg',
  'glb',
  'pto',
  'jgo',
  'gal',
  'bol',
  'unknown',
]);

export const AiExtractedItemSchema = z.object({
  code: z
    .string()
    .trim()
    .max(40)
    .nullable()
    .optional()
    .transform((v) => v ?? ''),
  name: z.string().trim().min(2).max(200),
  description: z
    .string()
    .trim()
    .max(400)
    .nullable()
    .optional()
    .transform((v) => v ?? ''),
  quantity: z.number().finite().nonnegative(),
  unit: z.string().trim().min(1).max(32),
  unitPrice: z.number().finite().nonnegative().nullable().optional(),
  page: z.number().int().positive().nullable().optional(),
  row: z.number().int().positive().nullable().optional(),
  excerpt: z.string().trim().min(2).max(500),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .nullable()
    .optional()
    .transform((v) => v ?? 0.85),
});

export const AiExtractionResponseSchema = z.object({
  documentRole: z.enum(['especificacion', 'presupuesto']),
  items: z.array(AiExtractedItemSchema),
  extractionNotes: z.array(z.string().max(300)).optional().default([]),
});

export const ShieldUrgencySchema = z.enum([
  'peligro_inmediato',
  'inspeccion_prioritaria',
  'evaluacion_programada',
  'monitoreo_preventivo',
]);

export const AiShieldObservationSchema = z.object({
  visibleObservations: z.array(z.string().trim().min(4).max(320)).min(1).max(8),
  missingInformation: z.array(z.string().trim().min(4).max(260)).min(1).max(8),
  preliminaryOrientation: z.string().trim().min(10).max(800),
  urgencyLevel: ShieldUrgencySchema,
  recommendedActions: z.array(z.string().trim().min(4).max(300)).min(1).max(8),
  limitations: z.array(z.string().trim().min(8).max(320)).min(1).max(6),
  normativeIds: z.array(z.string().trim().max(40)).optional().default([]),
  confidenceNote: z.string().trim().min(5).max(300),
});

export type AiExtractionResponse = z.infer<typeof AiExtractionResponseSchema>;
export type AiShieldObservation = z.infer<typeof AiShieldObservationSchema>;

export const ProjectFormSchema = z.object({
  code: z.string().trim().min(2, 'Ingresa un código de obra (ej. ATE-2026)').max(24),
  name: z.string().trim().min(3, 'Ingresa un nombre de obra').max(120),
  location: z.string().trim().min(2, 'Ingresa una ubicación').max(100),
  type: z.string().trim().min(2).max(60),
  description: z.string().trim().max(400).optional().default(''),
});

export function safeParseJsonWithSchema<T>(rawText: string, schema: z.ZodType<T>): {
  ok: true;
  data: T;
} | {
  ok: false;
  error: string;
} {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    return {
      ok: false,
      error: `Respuesta JSON inválida del modelo: ${err instanceof Error ? err.message : 'Error de sintaxis'}`,
    };
  }

  const result = schema.safeParse(parsed);
  if (!result.success) {
    const issues = result.error.issues
      .slice(0, 4)
      .map((i) => `${i.path.join('.') || 'raíz'}: ${i.message}`)
      .join('; ');
    return {
      ok: false,
      error: `La salida del modelo no cumplió el esquema estricto de validación (${issues}).`,
    };
  }

  return { ok: true, data: result.data };
}

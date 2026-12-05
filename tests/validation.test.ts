import { describe, expect, it } from 'vitest';
import { areUnitsCompatible, normalizeUnit } from '@/core/rules/units';
import {
  AiExtractionResponseSchema,
  AiShieldObservationSchema,
  safeParseJsonWithSchema,
} from '@/core/validation/schemas';
import { parseLocalizedNumber } from '@/utils/format';

describe('Validación de esquemas Zod, unidades y formatos numéricos', () => {
  it('normaliza sinónimos AEC de unidades y rechaza incompatibilidades', () => {
    expect(normalizeUnit('unidades')).toBe('und');
    expect(normalizeUnit('pza')).toBe('und');
    expect(normalizeUnit('m²')).toBe('m2');
    expect(normalizeUnit('M2')).toBe('m2');
    expect(normalizeUnit('m³')).toBe('m3');
    expect(normalizeUnit('metro lineal')).toBe('ml');
    expect(normalizeUnit('galón')).toBe('gal');

    expect(areUnitsCompatible('und', 'und')).toBe(true);
    expect(areUnitsCompatible('m2', 'gal')).toBe(false);
    expect(areUnitsCompatible('m2', 'und')).toBe(false);
    expect(areUnitsCompatible('unknown', 'unknown')).toBe(false);
  });

  it('interpreta números en formatos Perú/US y LATAM con moneda S/', () => {
    expect(parseLocalizedNumber('S/ 2,250.00')).toBe(2250);
    expect(parseLocalizedNumber('185.50')).toBe(185.5);
    expect(parseLocalizedNumber('1.250,75')).toBe(1250.75);
    expect(parseLocalizedNumber('abc')).toBeNull();
  });

  it('rechaza respuestas JSON malformadas o con cantidades negativas en RUMI EXTRACT', () => {
    const badJson = safeParseJsonWithSchema('{invalid json', AiExtractionResponseSchema);
    expect(badJson.ok).toBe(false);

    const negativeQty = safeParseJsonWithSchema(
      JSON.stringify({
        documentRole: 'presupuesto',
        items: [{ name: 'Puertas', quantity: -5, unit: 'und', excerpt: 'Puertas -5' }],
      }),
      AiExtractionResponseSchema,
    );
    expect(negativeQty.ok).toBe(false);

    const valid = safeParseJsonWithSchema(
      '```json\n{"documentRole":"especificacion","items":[{"name":"Puertas de madera","quantity":20,"unit":"und","excerpt":"Puertas de madera: 20 und"}]}\n```',
      AiExtractionResponseSchema,
    );
    expect(valid.ok).toBe(true);
  });

  it('valida el esquema estricto de observación RUMI SHIELD', () => {
    const invalidUrgency = safeParseJsonWithSchema(
      JSON.stringify({
        visibleObservations: ['Fisura diagonal'],
        missingInformation: ['Ancho en mm'],
        preliminaryOrientation: 'Revisar con ingeniero civil.',
        urgencyLevel: 'sin_riesgo',
        recommendedActions: ['Inspeccionar'],
        limitations: ['No es diagnóstico estructural.'],
        confidenceNote: 'Media',
      }),
      AiShieldObservationSchema,
    );
    expect(invalidUrgency.ok).toBe(false);
  });
});

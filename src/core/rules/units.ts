import type { CanonicalUnit } from '@/types/domain';

const UNIT_ALIASES: Record<CanonicalUnit, string[]> = {
  und: ['und', 'und.', 'unid', 'unid.', 'unidad', 'unidades', 'u', 'u.', 'pza', 'pzas', 'pieza', 'piezas', 'pz', 'c/u', 'ea', 'unit', 'units'],
  m2: ['m2', 'm²', 'mt2', 'mts2', 'm.2', 'metro cuadrado', 'metros cuadrados', 'sqm'],
  m3: ['m3', 'm³', 'mt3', 'mts3', 'm.3', 'metro cubico', 'metro cúbico', 'metros cubicos', 'metros cúbicos'],
  ml: ['ml', 'm.l.', 'm', 'mt', 'mts', 'metro', 'metros', 'metro lineal', 'metros lineales'],
  kg: ['kg', 'kg.', 'kilo', 'kilos', 'kilogramo', 'kilogramos'],
  glb: ['glb', 'gl', 'global', 'est', 'est.', 'estimado', 'lote', 'ls'],
  pto: ['pto', 'pto.', 'ptos', 'punto', 'puntos'],
  jgo: ['jgo', 'jgo.', 'jgos', 'juego', 'juegos', 'kit', 'set'],
  gal: ['gal', 'gal.', 'gln', 'galon', 'galón', 'galones'],
  bol: ['bol', 'bol.', 'bls', 'bolsa', 'bolsas', 'saco', 'sacos'],
  unknown: [],
};

const LOOKUP = new Map<string, CanonicalUnit>();
for (const [canonical, aliases] of Object.entries(UNIT_ALIASES) as [CanonicalUnit, string[]][]) {
  for (const alias of aliases) {
    LOOKUP.set(alias.toLowerCase(), canonical);
  }
}

export function normalizeUnit(rawUnit: string): CanonicalUnit {
  const cleaned = rawUnit
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');

  if (!cleaned) return 'unknown';
  const direct = LOOKUP.get(cleaned);
  if (direct) return direct;

  // Handle superscripts explicitly
  const plain = rawUnit.trim().toLowerCase().replace(/\s+/g, '');
  if (plain === 'm²' || plain === 'm^2') return 'm2';
  if (plain === 'm³' || plain === 'm^3') return 'm3';

  return 'unknown';
}

export function formatCanonicalUnit(unit: CanonicalUnit, fallbackRaw?: string): string {
  switch (unit) {
    case 'und':
      return 'und';
    case 'm2':
      return 'm²';
    case 'm3':
      return 'm³';
    case 'ml':
      return 'ml';
    case 'kg':
      return 'kg';
    case 'glb':
      return 'glb';
    case 'pto':
      return 'pto';
    case 'jgo':
      return 'jgo';
    case 'gal':
      return 'gal';
    case 'bol':
      return 'bol';
    default:
      return fallbackRaw?.trim() || 'sin unidad';
  }
}

/**
 * Regla estricta RUMI VERIFY: solo se comparan cantidades si ambas unidades
 * pertenecen a la misma unidad canónica conocida. Nunca se inventan equivalencias
 * (por ejemplo, m² frente a galones o unidades frente a metros lineales).
 */
export function areUnitsCompatible(a: CanonicalUnit, b: CanonicalUnit): boolean {
  if (a === 'unknown' || b === 'unknown') return false;
  return a === b;
}

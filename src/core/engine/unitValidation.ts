import type { ExtendedUnitInfo, UnitConversionResult } from './types';

const EXTENDED_UNIT_TABLE: Record<string, ExtendedUnitInfo> = {
  // Longitud (base: m)
  m: { canonical: 'ml', dimension: 'longitud', toBaseFactor: 1, displayLabel: 'm' },
  ml: { canonical: 'ml', dimension: 'longitud', toBaseFactor: 1, displayLabel: 'm' },
  'm.l.': { canonical: 'ml', dimension: 'longitud', toBaseFactor: 1, displayLabel: 'm' },
  mt: { canonical: 'ml', dimension: 'longitud', toBaseFactor: 1, displayLabel: 'm' },
  mts: { canonical: 'ml', dimension: 'longitud', toBaseFactor: 1, displayLabel: 'm' },
  metro: { canonical: 'ml', dimension: 'longitud', toBaseFactor: 1, displayLabel: 'm' },
  metros: { canonical: 'ml', dimension: 'longitud', toBaseFactor: 1, displayLabel: 'm' },
  'metro lineal': { canonical: 'ml', dimension: 'longitud', toBaseFactor: 1, displayLabel: 'm' },
  'metros lineales': { canonical: 'ml', dimension: 'longitud', toBaseFactor: 1, displayLabel: 'm' },
  cm: { canonical: 'cm', dimension: 'longitud', toBaseFactor: 0.01, displayLabel: 'cm' },
  'cm.': { canonical: 'cm', dimension: 'longitud', toBaseFactor: 0.01, displayLabel: 'cm' },
  centimetro: { canonical: 'cm', dimension: 'longitud', toBaseFactor: 0.01, displayLabel: 'cm' },
  centimetros: { canonical: 'cm', dimension: 'longitud', toBaseFactor: 0.01, displayLabel: 'cm' },
  mm: { canonical: 'mm', dimension: 'longitud', toBaseFactor: 0.001, displayLabel: 'mm' },
  'mm.': { canonical: 'mm', dimension: 'longitud', toBaseFactor: 0.001, displayLabel: 'mm' },
  milimetro: { canonical: 'mm', dimension: 'longitud', toBaseFactor: 0.001, displayLabel: 'mm' },
  milimetros: { canonical: 'mm', dimension: 'longitud', toBaseFactor: 0.001, displayLabel: 'mm' },

  // Superficie (base: m²)
  m2: { canonical: 'm2', dimension: 'superficie', toBaseFactor: 1, displayLabel: 'm²' },
  'm²': { canonical: 'm2', dimension: 'superficie', toBaseFactor: 1, displayLabel: 'm²' },
  'm^2': { canonical: 'm2', dimension: 'superficie', toBaseFactor: 1, displayLabel: 'm²' },
  mt2: { canonical: 'm2', dimension: 'superficie', toBaseFactor: 1, displayLabel: 'm²' },
  mts2: { canonical: 'm2', dimension: 'superficie', toBaseFactor: 1, displayLabel: 'm²' },
  'm.2': { canonical: 'm2', dimension: 'superficie', toBaseFactor: 1, displayLabel: 'm²' },
  'metro cuadrado': { canonical: 'm2', dimension: 'superficie', toBaseFactor: 1, displayLabel: 'm²' },
  'metros cuadrados': { canonical: 'm2', dimension: 'superficie', toBaseFactor: 1, displayLabel: 'm²' },
  sqm: { canonical: 'm2', dimension: 'superficie', toBaseFactor: 1, displayLabel: 'm²' },
  cm2: { canonical: 'cm2', dimension: 'superficie', toBaseFactor: 0.0001, displayLabel: 'cm²' },
  'cm²': { canonical: 'cm2', dimension: 'superficie', toBaseFactor: 0.0001, displayLabel: 'cm²' },
  'cm^2': { canonical: 'cm2', dimension: 'superficie', toBaseFactor: 0.0001, displayLabel: 'cm²' },

  // Volumen (base: m³)
  m3: { canonical: 'm3', dimension: 'volumen', toBaseFactor: 1, displayLabel: 'm³' },
  'm³': { canonical: 'm3', dimension: 'volumen', toBaseFactor: 1, displayLabel: 'm³' },
  'm^3': { canonical: 'm3', dimension: 'volumen', toBaseFactor: 1, displayLabel: 'm³' },
  mt3: { canonical: 'm3', dimension: 'volumen', toBaseFactor: 1, displayLabel: 'm³' },
  mts3: { canonical: 'm3', dimension: 'volumen', toBaseFactor: 1, displayLabel: 'm³' },
  'm.3': { canonical: 'm3', dimension: 'volumen', toBaseFactor: 1, displayLabel: 'm³' },
  'metro cubico': { canonical: 'm3', dimension: 'volumen', toBaseFactor: 1, displayLabel: 'm³' },
  'metros cubicos': { canonical: 'm3', dimension: 'volumen', toBaseFactor: 1, displayLabel: 'm³' },
  cm3: { canonical: 'cm3', dimension: 'volumen', toBaseFactor: 0.000001, displayLabel: 'cm³' },
  'cm³': { canonical: 'cm3', dimension: 'volumen', toBaseFactor: 0.000001, displayLabel: 'cm³' },
  'cm^3': { canonical: 'cm3', dimension: 'volumen', toBaseFactor: 0.000001, displayLabel: 'cm³' },

  // Masa (base: kg)
  kg: { canonical: 'kg', dimension: 'masa', toBaseFactor: 1, displayLabel: 'kg' },
  'kg.': { canonical: 'kg', dimension: 'masa', toBaseFactor: 1, displayLabel: 'kg' },
  kilo: { canonical: 'kg', dimension: 'masa', toBaseFactor: 1, displayLabel: 'kg' },
  kilos: { canonical: 'kg', dimension: 'masa', toBaseFactor: 1, displayLabel: 'kg' },
  kilogramo: { canonical: 'kg', dimension: 'masa', toBaseFactor: 1, displayLabel: 'kg' },
  kilogramos: { canonical: 'kg', dimension: 'masa', toBaseFactor: 1, displayLabel: 'kg' },
  g: { canonical: 'g', dimension: 'masa', toBaseFactor: 0.001, displayLabel: 'g' },
  gr: { canonical: 'g', dimension: 'masa', toBaseFactor: 0.001, displayLabel: 'g' },
  gramo: { canonical: 'g', dimension: 'masa', toBaseFactor: 0.001, displayLabel: 'g' },
  gramos: { canonical: 'g', dimension: 'masa', toBaseFactor: 0.001, displayLabel: 'g' },
  t: { canonical: 't', dimension: 'masa', toBaseFactor: 1000, displayLabel: 't' },
  ton: { canonical: 't', dimension: 'masa', toBaseFactor: 1000, displayLabel: 't' },
  'ton.': { canonical: 't', dimension: 'masa', toBaseFactor: 1000, displayLabel: 't' },
  tn: { canonical: 't', dimension: 'masa', toBaseFactor: 1000, displayLabel: 't' },
  tonelada: { canonical: 't', dimension: 'masa', toBaseFactor: 1000, displayLabel: 't' },
  toneladas: { canonical: 't', dimension: 'masa', toBaseFactor: 1000, displayLabel: 't' },

  // Cantidad (base: und)
  und: { canonical: 'und', dimension: 'cantidad', toBaseFactor: 1, displayLabel: 'und' },
  'und.': { canonical: 'und', dimension: 'cantidad', toBaseFactor: 1, displayLabel: 'und' },
  unid: { canonical: 'und', dimension: 'cantidad', toBaseFactor: 1, displayLabel: 'und' },
  'unid.': { canonical: 'und', dimension: 'cantidad', toBaseFactor: 1, displayLabel: 'und' },
  unidad: { canonical: 'und', dimension: 'cantidad', toBaseFactor: 1, displayLabel: 'und' },
  unidades: { canonical: 'und', dimension: 'cantidad', toBaseFactor: 1, displayLabel: 'und' },
  u: { canonical: 'und', dimension: 'cantidad', toBaseFactor: 1, displayLabel: 'und' },
  'u.': { canonical: 'und', dimension: 'cantidad', toBaseFactor: 1, displayLabel: 'und' },
  pza: { canonical: 'und', dimension: 'cantidad', toBaseFactor: 1, displayLabel: 'und' },
  pzas: { canonical: 'und', dimension: 'cantidad', toBaseFactor: 1, displayLabel: 'und' },
  pieza: { canonical: 'und', dimension: 'cantidad', toBaseFactor: 1, displayLabel: 'und' },
  piezas: { canonical: 'und', dimension: 'cantidad', toBaseFactor: 1, displayLabel: 'und' },
  pz: { canonical: 'und', dimension: 'cantidad', toBaseFactor: 1, displayLabel: 'und' },
  'c/u': { canonical: 'und', dimension: 'cantidad', toBaseFactor: 1, displayLabel: 'und' },
  ea: { canonical: 'und', dimension: 'cantidad', toBaseFactor: 1, displayLabel: 'und' },
  unit: { canonical: 'und', dimension: 'cantidad', toBaseFactor: 1, displayLabel: 'und' },
  units: { canonical: 'und', dimension: 'cantidad', toBaseFactor: 1, displayLabel: 'und' },

  // Global (base: glb)
  glb: { canonical: 'glb', dimension: 'global', toBaseFactor: 1, displayLabel: 'glb' },
  'glb.': { canonical: 'glb', dimension: 'global', toBaseFactor: 1, displayLabel: 'glb' },
  gl: { canonical: 'glb', dimension: 'global', toBaseFactor: 1, displayLabel: 'glb' },
  global: { canonical: 'glb', dimension: 'global', toBaseFactor: 1, displayLabel: 'glb' },
  est: { canonical: 'glb', dimension: 'global', toBaseFactor: 1, displayLabel: 'glb' },
  'est.': { canonical: 'glb', dimension: 'global', toBaseFactor: 1, displayLabel: 'glb' },
  estimado: { canonical: 'glb', dimension: 'global', toBaseFactor: 1, displayLabel: 'glb' },
  lote: { canonical: 'glb', dimension: 'global', toBaseFactor: 1, displayLabel: 'glb' },
  ls: { canonical: 'glb', dimension: 'global', toBaseFactor: 1, displayLabel: 'glb' },

  // Punto / Juego / Comerciales no convertibles sin APU
  pto: { canonical: 'pto', dimension: 'punto', toBaseFactor: 1, displayLabel: 'pto' },
  'pto.': { canonical: 'pto', dimension: 'punto', toBaseFactor: 1, displayLabel: 'pto' },
  ptos: { canonical: 'pto', dimension: 'punto', toBaseFactor: 1, displayLabel: 'pto' },
  punto: { canonical: 'pto', dimension: 'punto', toBaseFactor: 1, displayLabel: 'pto' },
  puntos: { canonical: 'pto', dimension: 'punto', toBaseFactor: 1, displayLabel: 'pto' },
  jgo: { canonical: 'jgo', dimension: 'juego', toBaseFactor: 1, displayLabel: 'jgo' },
  'jgo.': { canonical: 'jgo', dimension: 'juego', toBaseFactor: 1, displayLabel: 'jgo' },
  jgos: { canonical: 'jgo', dimension: 'juego', toBaseFactor: 1, displayLabel: 'jgo' },
  juego: { canonical: 'jgo', dimension: 'juego', toBaseFactor: 1, displayLabel: 'jgo' },
  juegos: { canonical: 'jgo', dimension: 'juego', toBaseFactor: 1, displayLabel: 'jgo' },
  kit: { canonical: 'jgo', dimension: 'juego', toBaseFactor: 1, displayLabel: 'jgo' },
  set: { canonical: 'jgo', dimension: 'juego', toBaseFactor: 1, displayLabel: 'jgo' },
  gal: { canonical: 'gal', dimension: 'volumen_comercial', toBaseFactor: 1, displayLabel: 'gal' },
  'gal.': { canonical: 'gal', dimension: 'volumen_comercial', toBaseFactor: 1, displayLabel: 'gal' },
  gln: { canonical: 'gal', dimension: 'volumen_comercial', toBaseFactor: 1, displayLabel: 'gal' },
  galon: { canonical: 'gal', dimension: 'volumen_comercial', toBaseFactor: 1, displayLabel: 'gal' },
  galones: { canonical: 'gal', dimension: 'volumen_comercial', toBaseFactor: 1, displayLabel: 'gal' },
  bol: { canonical: 'bol', dimension: 'empaque', toBaseFactor: 1, displayLabel: 'bol' },
  'bol.': { canonical: 'bol', dimension: 'empaque', toBaseFactor: 1, displayLabel: 'bol' },
  bls: { canonical: 'bol', dimension: 'empaque', toBaseFactor: 1, displayLabel: 'bol' },
  bolsa: { canonical: 'bol', dimension: 'empaque', toBaseFactor: 1, displayLabel: 'bol' },
  bolsas: { canonical: 'bol', dimension: 'empaque', toBaseFactor: 1, displayLabel: 'bol' },
  saco: { canonical: 'bol', dimension: 'empaque', toBaseFactor: 1, displayLabel: 'bol' },
  sacos: { canonical: 'bol', dimension: 'empaque', toBaseFactor: 1, displayLabel: 'bol' },
};

const UNKNOWN_UNIT: ExtendedUnitInfo = {
  canonical: 'unknown',
  dimension: 'desconocida',
  toBaseFactor: 1,
  displayLabel: 'sin unidad',
};

export function resolveUnitDimension(rawUnit: string): ExtendedUnitInfo {
  const trimmed = (rawUnit ?? '').trim();
  if (!trimmed) return UNKNOWN_UNIT;

  // Direct lookup preserving superscripts (m², m³, cm², cm³)
  const lowerDirect = trimmed.toLowerCase().replace(/\s+/g, ' ');
  if (EXTENDED_UNIT_TABLE[lowerDirect]) {
    return EXTENDED_UNIT_TABLE[lowerDirect];
  }

  // Normalized lookup stripping accents
  const normalized = lowerDirect
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
  if (EXTENDED_UNIT_TABLE[normalized]) {
    return EXTENDED_UNIT_TABLE[normalized];
  }

  const compact = normalized.replace(/\s+/g, '');
  if (EXTENDED_UNIT_TABLE[compact]) {
    return EXTENDED_UNIT_TABLE[compact];
  }

  return {
    ...UNKNOWN_UNIT,
    displayLabel: trimmed,
  };
}

/**
 * Validación dimensional estricta (Sección 10):
 * Permite conversión ÚNICAMENTE dentro de la misma dimensión física exacta
 * (1 m = 100 cm, 1 m² = 10 000 cm², 1 m³ = 1 000 000 cm³, 1 t = 1 000 kg).
 * Nunca convierte m² ↔ m³, kg ↔ m³, und ↔ m, glb ↔ und ni m² ↔ gal.
 */
export function evaluateUnitCompatibilityAndConvert(
  refUnitRaw: string,
  budUnitRaw: string,
  budQty: number | null,
): UnitConversionResult {
  const infoRef = resolveUnitDimension(refUnitRaw);
  const infoBud = resolveUnitDimension(budUnitRaw);

  if (infoRef.dimension === 'desconocida' || infoBud.dimension === 'desconocida') {
    return {
      compatible: false,
      sameUnit: false,
      dimensionA: infoRef.dimension,
      dimensionB: infoBud.dimension,
      factorBtoA: null,
      convertedBudgetQty: null,
      reason: `Unidad no reconocida o ausente ("${refUnitRaw}" vs "${budUnitRaw}"). No se permite cálculo automático.`,
    };
  }

  if (infoRef.dimension !== infoBud.dimension) {
    return {
      compatible: false,
      sameUnit: false,
      dimensionA: infoRef.dimension,
      dimensionB: infoBud.dimension,
      factorBtoA: null,
      convertedBudgetQty: null,
      reason: `Dimensiones incompatibles: ${infoRef.displayLabel} (${infoRef.dimension}) frente a ${infoBud.displayLabel} (${infoBud.dimension}). Prohibida la conversión automática sin factor técnico documentado en APU.`,
    };
  }

  const sameUnit = infoRef.canonical === infoBud.canonical;
  const factorBtoA = infoBud.toBaseFactor / infoRef.toBaseFactor;
  const convertedBudgetQty =
    budQty !== null && Number.isFinite(budQty)
      ? Math.round((budQty * factorBtoA + Number.EPSILON) * 1_000_000) / 1_000_000
      : null;

  return {
    compatible: true,
    sameUnit,
    dimensionA: infoRef.dimension,
    dimensionB: infoBud.dimension,
    factorBtoA,
    convertedBudgetQty,
    reason: sameUnit
      ? `Unidades idénticas (${infoRef.displayLabel}).`
      : `Conversión dimensional exacta dentro de ${infoRef.dimension}: 1 ${infoBud.displayLabel} = ${factorBtoA} ${infoRef.displayLabel}.`,
  };
}

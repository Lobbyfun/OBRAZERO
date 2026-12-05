import type { NormalizedLineItem } from './types';
import { evaluateUnitCompatibilityAndConvert } from './unitValidation';

const STOP_WORDS = new Set([
  'de',
  'del',
  'la',
  'las',
  'el',
  'los',
  'en',
  'con',
  'para',
  'por',
  'y',
  'e',
  'o',
  'a',
  'al',
  'un',
  'una',
  'suministro',
  'instalacion',
  'colocacion',
  'incluye',
  'segun',
  'plano',
  'planos',
  'normal',
]);

/**
 * Equivalencias terminológicas verificadas del sector construcción peruano (Sección 08).
 */
const TERMINOLOGY_SYNONYMS: Record<string, string> = {
  epi: 'epp',
  epps: 'epp',
  epis: 'epp',
  fierro: 'acero',
  armadura: 'acero',
  varilla: 'acero',
  corrugado: 'acero',
  revoque: 'tarrajeo',
  falso: 'falsopiso',
  aliger: 'aligerada',
  aligerado: 'aligerada',
  aligeradas: 'aligerada',
  techo: 'losa',
  zanja: 'excavacion',
  zanjas: 'excavacion',
  desmonte: 'excedente',
  psst: 'seguridad',
  sst: 'seguridad',
  seguridad: 'seguridad',
  sismica: 'dilatacion',
  expansion: 'dilatacion',
  guardian: 'guardiania',
  contraplacada: 'madera',
  cedro: 'madera',
};

export interface TechnicalAttributes {
  fcKgCm2: number | null;
  rebarDiameters: string[];
  materialClass: string | null;
}

export function extractTechnicalAttributes(text: string): TechnicalAttributes {
  const norm = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  // Extract concrete compressive strength f'c=XXX kg/cm2
  const fcMatch = norm.match(/f\s*['’]?\s*c\s*=?\s*(\d{3})\s*kg/i);
  const fcKgCm2 = fcMatch ? Number(fcMatch[1]) : null;

  // Extract rebar diameters like 1/4", 3/8", 1/2", 5/8", 3/4", 1"
  const diamMatches = Array.from(
    norm.matchAll(/(?:ø|fi|phi|diam(?:etro)?\.?\s*|varilla\s*|acero\s*)?(1\/4|3\/8|1\/2|5\/8|3\/4|1)\s*(?:"|pulg|plg)/gi),
  ).map((m) => m[1]);
  const rebarDiameters = Array.from(new Set(diamMatches));

  // Extract primary material class to avoid false matches (e.g. madera vs aluminio)
  let materialClass: string | null = null;
  if (/\b(?:madera|cedro|tornillo|melamine)\b/.test(norm)) materialClass = 'madera';
  else if (/\b(?:aluminio|metalic[oa]|fierro|acero)\b/.test(norm) && !/\bacero\b.*\bfy\b/.test(norm))
    materialClass = 'metal';
  else if (/\b(?:pvc|hdpe|polietileno)\b/.test(norm)) materialClass = 'polimero';
  else if (/\b(?:porcelanato|ceramic[oa]|arcilla|ladrillo)\b/.test(norm)) materialClass = 'ceramico';

  return { fcKgCm2, rebarDiameters, materialClass };
}

export function normalizeTerminology(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeNormalized(text: string): string[] {
  const norm = normalizeTerminology(text);
  return norm
    .split(' ')
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t))
    .map((t) => {
      const stemmed =
        t.length > 4 && t.endsWith('es')
          ? t.slice(0, -2)
          : t.length > 3 && t.endsWith('s')
            ? t.slice(0, -1)
            : t;
      return TERMINOLOGY_SYNONYMS[t] ?? TERMINOLOGY_SYNONYMS[stemmed] ?? stemmed;
    });
}

export function computeSemanticSimilarityV2(nameA: string, nameB: string): number {
  const normA = normalizeTerminology(nameA);
  const normB = normalizeTerminology(nameB);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  const setA = new Set(tokenizeNormalized(nameA));
  const setB = new Set(tokenizeNormalized(nameB));
  if (setA.size === 0 || setB.size === 0) return 0;

  let overlap = 0;
  for (const t of setA) {
    if (setB.has(t)) overlap++;
  }

  const union = new Set([...setA, ...setB]).size;
  const jaccard = overlap / union;
  const containment = overlap / Math.min(setA.size, setB.size);
  return Number((jaccard * 0.6 + containment * 0.4).toFixed(4));
}

export interface TechnicalSpecMismatch {
  hasMismatch: boolean;
  kind?: 'concreto_fc' | 'diametro_acero' | 'material';
  detail?: string;
}

export function checkTechnicalCompatibility(
  specItem: NormalizedLineItem,
  budgetItem: NormalizedLineItem,
): TechnicalSpecMismatch {
  const attrA = extractTechnicalAttributes(`${specItem.name} ${specItem.description ?? ''}`);
  const attrB = extractTechnicalAttributes(`${budgetItem.name} ${budgetItem.description ?? ''}`);

  if (attrA.fcKgCm2 !== null && attrB.fcKgCm2 !== null && attrA.fcKgCm2 !== attrB.fcKgCm2) {
    return {
      hasMismatch: true,
      kind: 'concreto_fc',
      detail: `Resistencia especificada f'c=${attrA.fcKgCm2} kg/cm² difiere de presupuesto f'c=${attrB.fcKgCm2} kg/cm².`,
    };
  }

  if (
    attrA.rebarDiameters.length > 0 &&
    attrB.rebarDiameters.length > 0 &&
    attrA.rebarDiameters.join(',') !== attrB.rebarDiameters.join(',')
  ) {
    return {
      hasMismatch: true,
      kind: 'diametro_acero',
      detail: `Diámetro de acero especificado (${attrA.rebarDiameters.join(', ')}) difiere de presupuesto (${attrB.rebarDiameters.join(', ')}).`,
    };
  }

  if (
    attrA.materialClass &&
    attrB.materialClass &&
    attrA.materialClass !== attrB.materialClass
  ) {
    return {
      hasMismatch: true,
      kind: 'material',
      detail: `Material especificado (${attrA.materialClass}) difiere del presupuestado (${attrB.materialClass}).`,
    };
  }

  return { hasMismatch: false };
}

export interface MatchCandidateV2 {
  budgetItem: NormalizedLineItem;
  score: number;
  matchedByCode: boolean;
  techMismatch: TechnicalSpecMismatch;
}

export interface MatchResultV2 {
  status: 'matched' | 'grouped' | 'ambiguous' | 'unmatched';
  best?: MatchCandidateV2;
  runnerUp?: MatchCandidateV2;
  groupedSpecItems?: NormalizedLineItem[];
  reason?: string;
}

/**
 * Motor de emparejamiento V2.0 (Sección 08):
 * - Coincidencia por código + similitud normalizada + equivalencias (EPI/EPP, Und/Unidad, m2/m², Glb/Global)
 * - Protege contra mezclas de f'c, diámetros o materiales distintos cuando no hay código exacto
 * - Detecta agrupaciones de múltiples partidas de especificación dentro de una partida global presupuestada
 * - Garantiza cero doble contabilización mediante usedBudgetIds
 */
export function matchItemsV2(
  specItems: NormalizedLineItem[],
  budgetItems: NormalizedLineItem[],
): {
  decisions: Map<string, MatchResultV2>;
  unmatchedBudgetItems: NormalizedLineItem[];
  groupings: { budgetItem: NormalizedLineItem; specItems: NormalizedLineItem[] }[];
} {
  const decisions = new Map<string, MatchResultV2>();
  const usedBudgetIds = new Set<string>();
  const matchedSpecIds = new Set<string>();
  const groupings: { budgetItem: NormalizedLineItem; specItems: NormalizedLineItem[] }[] = [];

  // Pass 1: Exact code matches (only if descriptions aren't totally unrelated)
  for (const spec of specItems) {
    if (!spec.code) continue;
    const cleanCode = spec.code.trim().toLowerCase();
    const candidates = budgetItems.filter(
      (b) => !usedBudgetIds.has(b.id) && b.code && b.code.trim().toLowerCase() === cleanCode,
    );
    if (candidates.length === 1) {
      const cand = candidates[0];
      const sim = computeSemanticSimilarityV2(spec.name, cand.name);
      const techMismatch = checkTechnicalCompatibility(spec, cand);
      if (sim >= 0.35) {
        usedBudgetIds.add(cand.id);
        matchedSpecIds.add(spec.id);
        decisions.set(spec.id, {
          status: 'matched',
          best: { budgetItem: cand, score: Math.max(0.92, sim), matchedByCode: true, techMismatch },
        });
      } else {
        decisions.set(spec.id, {
          status: 'ambiguous',
          best: { budgetItem: cand, score: sim, matchedByCode: true, techMismatch },
          reason: `El código ${spec.code} coincide, pero las descripciones difieren significativamente ("${spec.name}" vs "${cand.name}").`,
        });
        matchedSpecIds.add(spec.id);
      }
    }
  }

  // Pass 1.5: Detect genuine groupings BEFORE greedy 1-to-1 semantic matching
  // (e.g. 2+ unmatched spec items like "Señalización" + "Capacitación" grouped inside 1 global budget item)
  const uncodedSpecs = specItems.filter((s) => !matchedSpecIds.has(s.id));
  const freeBudgetsBeforePass2 = budgetItems.filter((b) => !usedBudgetIds.has(b.id));

  for (const bud of freeBudgetsBeforePass2) {
    const budTokens = new Set(tokenizeNormalized(`${bud.name} ${bud.description ?? ''}`));
    if (budTokens.size < 3) continue;

    const coveredSpecs = uncodedSpecs.filter((sp) => {
      if (matchedSpecIds.has(sp.id)) return false;
      const spTokens = tokenizeNormalized(sp.name);
      if (spTokens.length === 0 || spTokens.length >= budTokens.size) return false;
      const shared = spTokens.filter((t) => budTokens.has(t));
      return shared.length >= 2 || (shared.length >= 1 && shared.length / spTokens.length >= 0.5);
    });

    if (coveredSpecs.length >= 2) {
      usedBudgetIds.add(bud.id);
      groupings.push({ budgetItem: bud, specItems: coveredSpecs });
      for (const sp of coveredSpecs) {
        matchedSpecIds.add(sp.id);
        decisions.set(sp.id, {
          status: 'grouped',
          best: {
            budgetItem: bud,
            score: 0.72,
            matchedByCode: false,
            techMismatch: { hasMismatch: false },
          },
          groupedSpecItems: coveredSpecs,
          reason: `Posible agrupación: ${coveredSpecs.length} partidas de especificación parecen agrupadas dentro de "${bud.name}" en presupuesto. Requiere validación profesional.`,
        });
      }
    }
  }

  // Pass 2: Semantic + unit + technical-attribute matching for remaining spec items
  const remainingSpecs = specItems.filter((s) => !matchedSpecIds.has(s.id));
  for (const spec of remainingSpecs) {
    const available = budgetItems.filter((b) => !usedBudgetIds.has(b.id));
    if (available.length === 0) {
      decisions.set(spec.id, {
        status: 'unmatched',
        reason: 'No quedan partidas disponibles en el presupuesto.',
      });
      continue;
    }

    const scored: MatchCandidateV2[] = available
      .map((budgetItem) => {
        const baseSim = computeSemanticSimilarityV2(spec.name, budgetItem.name);
        const unitCompat = evaluateUnitCompatibilityAndConvert(spec.unitRaw, budgetItem.unitRaw, null);
        const techMismatch = checkTechnicalCompatibility(spec, budgetItem);

        // Penalize semantic match if incompatible technical material/diameter/f'c when codes don't match
        let adjusted = baseSim + (unitCompat.compatible ? 0.04 : 0);
        if (techMismatch.hasMismatch) {
          adjusted = Math.max(0, adjusted - 0.35);
        }
        return {
          budgetItem,
          score: Number(Math.min(1, adjusted).toFixed(4)),
          matchedByCode: false,
          techMismatch,
        };
      })
      .sort((a, b) => b.score - a.score);

    const best = scored[0];
    const runnerUp = scored[1];

    if (!best || best.score < 0.38) {
      // If there was a technical mismatch on a high-text-similarity item, report as ambiguous (requires review!)
      const rawHighText = available
        .map((b) => ({
          b,
          sim: computeSemanticSimilarityV2(spec.name, b.name),
          tm: checkTechnicalCompatibility(spec, b),
        }))
        .sort((a, b) => b.sim - a.sim)[0];

      if (rawHighText && rawHighText.sim >= 0.55 && rawHighText.tm.hasMismatch) {
        decisions.set(spec.id, {
          status: 'ambiguous',
          best: {
            budgetItem: rawHighText.b,
            score: rawHighText.sim,
            matchedByCode: false,
            techMismatch: rawHighText.tm,
          },
          reason: `Incompatibilidad técnica detectada: ${rawHighText.tm.detail} No se asume equivalencia automática.`,
        });
        continue;
      }

      decisions.set(spec.id, {
        status: 'unmatched',
        reason: 'No se encontró una partida equivalente en el presupuesto.',
      });
      continue;
    }

    if (best.score < 0.62) {
      decisions.set(spec.id, {
        status: 'ambiguous',
        best,
        runnerUp,
        reason: `Coincidencia parcial (${Math.round(best.score * 100)}%) entre "${spec.name}" y "${best.budgetItem.name}". Requiere confirmación profesional.`,
      });
      continue;
    }

    if (runnerUp && best.score - runnerUp.score < 0.08 && runnerUp.score >= 0.55) {
      decisions.set(spec.id, {
        status: 'ambiguous',
        best,
        runnerUp,
        reason: `Empate entre candidatas en presupuesto ("${best.budgetItem.name}" y "${runnerUp.budgetItem.name}").`,
      });
      continue;
    }

    usedBudgetIds.add(best.budgetItem.id);
    matchedSpecIds.add(spec.id);
    decisions.set(spec.id, { status: 'matched', best, runnerUp });
  }

  // Pass 3: Detect groupings — multiple unmatched spec items covered by 1 remaining (typically Glb/grouped) budget item
  const unmatchedSpecs = specItems.filter((s) => decisions.get(s.id)?.status === 'unmatched');
  const remainingBudgets = budgetItems.filter((b) => !usedBudgetIds.has(b.id));

  for (const bud of remainingBudgets) {
    const budTokens = new Set(tokenizeNormalized(`${bud.name} ${bud.description ?? ''}`));
    if (budTokens.size < 2) continue;

    const coveredSpecs = unmatchedSpecs.filter((sp) => {
      if (decisions.get(sp.id)?.status !== 'unmatched') return false;
      const spTokens = tokenizeNormalized(sp.name);
      if (spTokens.length === 0) return false;
      const shared = spTokens.filter((t) => budTokens.has(t));
      return shared.length >= 1 && shared.length / spTokens.length >= 0.34;
    });

    if (coveredSpecs.length >= 2) {
      usedBudgetIds.add(bud.id);
      groupings.push({ budgetItem: bud, specItems: coveredSpecs });
      for (const sp of coveredSpecs) {
        decisions.set(sp.id, {
          status: 'grouped',
          best: {
            budgetItem: bud,
            score: 0.7,
            matchedByCode: false,
            techMismatch: { hasMismatch: false },
          },
          groupedSpecItems: coveredSpecs,
          reason: `Posible agrupación: ${coveredSpecs.length} partidas de especificación parecen agrupadas dentro de "${bud.name}" en presupuesto. Requiere validación profesional.`,
        });
      }
    }
  }

  const unmatchedBudgetItems = budgetItems.filter((b) => !usedBudgetIds.has(b.id));
  return { decisions, unmatchedBudgetItems, groupings };
}

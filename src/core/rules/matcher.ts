import type { ExtractedLineItem } from '@/types/domain';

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
]);

export function normalizeItemName(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeItemName(text: string): string[] {
  const norm = normalizeItemName(text);
  return norm
    .split(' ')
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token))
    .map((token) => {
      // Lightweight Spanish plural stemming for common AEC nouns (puertas -> puerta, ventanas -> ventana)
      if (token.length > 4 && token.endsWith('es')) return token.slice(0, -2);
      if (token.length > 3 && token.endsWith('s')) return token.slice(0, -1);
      return token;
    });
}

export function computeNameSimilarity(nameA: string, nameB: string): number {
  const normA = normalizeItemName(nameA);
  const normB = normalizeItemName(nameB);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  const tokensA = new Set(tokenizeItemName(nameA));
  const tokensB = new Set(tokenizeItemName(nameB));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let overlap = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) overlap++;
  }

  const union = new Set([...tokensA, ...tokensB]).size;
  const jaccard = overlap / union;
  const containment = overlap / Math.min(tokensA.size, tokensB.size);

  return Number((jaccard * 0.65 + containment * 0.35).toFixed(4));
}

export interface MatchCandidate {
  budgetItem: ExtractedLineItem;
  score: number;
  matchedByCode: boolean;
}

export interface MatchDecision {
  status: 'matched' | 'ambiguous' | 'unmatched';
  best?: MatchCandidate;
  runnerUp?: MatchCandidate;
  reason?: string;
}

/**
 * Emparejamiento determinista entre una partida de especificación y las partidas del presupuesto.
 * Regla de rigor: si no hay certeza suficiente o existe empate entre candidatas, marca como ambigua
 * para revisión humana en lugar de forzar un cálculo erróneo.
 */
export function findBestBudgetMatch(
  specItem: ExtractedLineItem,
  budgetItems: ExtractedLineItem[],
  usedBudgetIds: Set<string>,
): MatchDecision {
  const available = budgetItems.filter((b) => !usedBudgetIds.has(b.id));
  if (available.length === 0) {
    return { status: 'unmatched', reason: 'No hay partidas disponibles en el presupuesto.' };
  }

  // 1. Exact code match if both sides carry a valid code AND names are not completely unrelated
  if (specItem.code) {
    const specCodeClean = specItem.code.trim().toLowerCase();
    const codeMatches = available.filter(
      (b) => b.code && b.code.trim().toLowerCase() === specCodeClean,
    );
    if (codeMatches.length === 1) {
      const candidate = codeMatches[0];
      const nameSim = computeNameSimilarity(specItem.name, candidate.name);
      if (nameSim >= 0.35) {
        return {
          status: 'matched',
          best: { budgetItem: candidate, score: Math.max(0.92, nameSim), matchedByCode: true },
        };
      }
      return {
        status: 'ambiguous',
        best: { budgetItem: candidate, score: nameSim, matchedByCode: true },
        reason: `El código ${specItem.code} coincide, pero las descripciones difieren significativamente ("${specItem.name}" vs "${candidate.name}").`,
      };
    }
  }

  // 2. Semantic token similarity scoring
  const scored: MatchCandidate[] = available
    .map((budgetItem) => ({
      budgetItem,
      score: computeNameSimilarity(specItem.name, budgetItem.name),
      matchedByCode: false,
    }))
    .sort((a, b) => b.score - a.score);

  const best = scored[0];
  const runnerUp = scored[1];

  if (!best || best.score < 0.38) {
    return {
      status: 'unmatched',
      reason: 'No se encontró una partida equivalente en el presupuesto.',
    };
  }

  // Ambiguous zone: low-moderate similarity OR close tie with runner-up
  if (best.score < 0.62) {
    return {
      status: 'ambiguous',
      best,
      runnerUp,
      reason: `Coincidencia parcial de texto (${Math.round(best.score * 100)}%) entre "${specItem.name}" y "${best.budgetItem.name}". Requiere confirmación del profesional.`,
    };
  }

  if (runnerUp && best.score - runnerUp.score < 0.08 && runnerUp.score >= 0.55) {
    return {
      status: 'ambiguous',
      best,
      runnerUp,
      reason: `Múltiples partidas candidatas en presupuesto ("${best.budgetItem.name}" y "${runnerUp.budgetItem.name}").`,
    };
  }

  return {
    status: 'matched',
    best,
    runnerUp,
  };
}

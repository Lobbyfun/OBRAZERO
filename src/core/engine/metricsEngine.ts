import type { AuditIndicatorsV2, AuditObservationV2, ClassificationMetrics } from './types';

function roundPct(num: number, denom: number): number | null {
  if (denom <= 0 || !Number.isFinite(num) || !Number.isFinite(denom)) {
    return null;
  }
  return Math.round(((num / denom) * 100 + Number.EPSILON) * 10) / 10;
}

/**
 * Calcula los indicadores diferenciados de auditoría (Sección 15 — cero porcentajes ficticios).
 * - C = (Reglas conformes / Reglas evaluadas con conclusión) × 100
 * - K = (Reglas evaluadas con conclusión / Total de reglas aplicables identificadas) × 100
 * - T = (Observaciones con evidencia validada / Total de observaciones) × 100
 * Si algún denominador es 0, devuelve null ("No calculable").
 */
export function computeAuditIndicatorsV2(params: {
  observations: AuditObservationV2[];
  applicableConforming: number;
  applicableNonConforming: number;
  nonVerifiable: number;
  indeterminateApplicability: number;
}): AuditIndicatorsV2 {
  const evaluadasConConclusion = params.applicableConforming + params.applicableNonConforming;
  const totalAplicables = evaluadasConConclusion + params.nonVerifiable;

  const totalObs = params.observations.length;
  const validatedObs = params.observations.filter((o) => o.evidencia_validada).length;
  const pendingReview = params.observations.filter((o) => o.necesidad_revision_profesional).length;
  const criticalCount = params.observations.filter((o) => o.severidad === 'CRITICA').length;

  return {
    cumplimiento_reglas_evaluadas: roundPct(params.applicableConforming, evaluadasConConclusion),
    cobertura_normativa: roundPct(evaluadasConConclusion, totalAplicables),
    trazabilidad_documental: roundPct(validatedObs, totalObs),
    reglas_conformes: params.applicableConforming,
    reglas_incumplidas: params.applicableNonConforming,
    reglas_evaluadas_con_conclusion: evaluadasConConclusion,
    reglas_no_verificables: params.nonVerifiable,
    reglas_aplicabilidad_indeterminada: params.indeterminateApplicability,
    total_reglas_aplicables: totalAplicables,
    observaciones_totales: totalObs,
    observaciones_con_evidencia_validada: validatedObs,
    observaciones_pendientes_revision: pendingReview,
    observaciones_criticas: criticalCount,
    advertencia_alcance:
      'Indicadores calculados exclusivamente sobre las reglas aplicables evaluadas con la documentación cargada. No constituyen certificación de cumplimiento integral del RNE ni dictamen profesional.',
  };
}

/**
 * Métricas de evaluación sobre conjuntos independientes etiquetados (Sección 15 y 21):
 * P = VP / (VP + FP)
 * R = VP / (VP + FN)
 * F1 = 2 × P × R / (P + R)
 */
export function computeClassificationMetrics(params: {
  tp: number;
  fp: number;
  fn: number;
  sampleSize?: number;
}): ClassificationMetrics {
  const { tp, fp, fn } = params;
  const precision = tp + fp > 0 ? Math.round((tp / (tp + fp)) * 10000) / 10000 : null;
  const recall = tp + fn > 0 ? Math.round((tp / (tp + fn)) * 10000) / 10000 : null;
  const f1 =
    precision !== null && recall !== null && precision + recall > 0
      ? Math.round(((2 * precision * recall) / (precision + recall)) * 10000) / 10000
      : null;

  return {
    tp,
    fp,
    fn,
    precision,
    recall,
    f1,
    sampleSize: params.sampleSize ?? tp + fp + fn,
  };
}

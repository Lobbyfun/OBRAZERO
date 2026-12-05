import type { CanonicalUnit, ExtractedLineItem, Finding, NormativeComplianceReport } from '@/types/domain';

/**
 * Estados explícitos del valor de un dato extraído (Sección 07).
 * Diferencia ausente vs cero vs ilegible vs ambiguo vs confirmado.
 */
export type DataValueState = 'confirmado' | 'cero' | 'ausente' | 'ilegible' | 'ambiguo';

/**
 * Estados canónicos de observación V2.0 (Sección 14).
 */
export type ObservationVerificationStatus =
  | 'CONFORME_EN_REGLA_EVALUADA'
  | 'NO_CONFORME_DOCUMENTAL_VERIFICADO'
  | 'DISCREPANCIA_CUANTITATIVA'
  | 'POSIBLE_OMISION'
  | 'REQUIERE_REVISION'
  | 'NO_VERIFICABLE'
  | 'NO_APLICA';

/**
 * Severidades oficiales V2.0 (Sección 14).
 */
export type ObservationSeverityV2 = 'CRITICA' | 'ALTA' | 'MEDIA' | 'BAJA' | 'INFORMATIVA';

export type ObservationTypeV2 =
  | 'cantidad_exceso'
  | 'cantidad_deficit'
  | 'cantidad_conforme'
  | 'unidad_incompatible'
  | 'unidad_normativa'
  | 'omision_partida'
  | 'partida_sin_respaldo'
  | 'emparejamiento_ambiguo'
  | 'agrupacion_detectada'
  | 'duplicado_codigo'
  | 'dato_ausente_o_ambiguo'
  | 'parcial_inconsistente'
  | 'seguridad_salud_sst'
  | 'resistencia_concreto_fc'
  | 'coherencia_fisica_metrado'
  | 'codificacion_normativa'
  | 'juntas_dilatacion'
  | 'precio_sin_sustento'
  | 'inyeccion_prompt_detectada'
  | 'vigencia_normativa_no_determinable';

export type ProjectNature = 'privado' | 'publico' | 'desconocido';
export type ProjectCategory = 'edificacion' | 'habilitacion_urbana' | 'mixto' | 'desconocido';
export type BudgetScope = 'completo' | 'parcial' | 'desconocido';

export type UserRole =
  | 'administrador'
  | 'ingeniero_responsable'
  | 'auditor'
  | 'supervisor'
  | 'consulta';

export interface ProjectAuditContext {
  projectId: string;
  organizationId?: string;
  nature: ProjectNature;
  category: ProjectCategory;
  budgetScope: BudgetScope;
  projectDateIso: string; // YYYY-MM-DD used to evaluate normative validity
  locationDepartment?: string;
  requireOfficialOeCoding?: boolean;
  complementaryDocumentNames?: string[];
  hasComplementarySafetyDoc?: boolean;
}

export interface DecimalPolicy {
  quantityDecimals: number;
  currencyDecimals: number;
  quantityMatchTolerance: number; // Explicit configurable tolerance (default 0.0001; not a normative tolerance)
  partialCheckTolerancePen: number; // Explicit tolerance for Qp * Pp vs declaredPartial (default 0.05 PEN)
}

export const DEFAULT_DECIMAL_POLICY: DecimalPolicy = {
  quantityDecimals: 4,
  currencyDecimals: 2,
  quantityMatchTolerance: 0.0001,
  partialCheckTolerancePen: 0.05,
};

/**
 * Partida enriquecida V2.0 conservando contenido original y estado explícito de datos.
 */
export interface NormalizedLineItem extends ExtractedLineItem {
  specialty?: string;
  normativeCode?: string | null;
  currency?: string | null;
  declaredPartial?: number | null;
  quantityState: DataValueState;
  unitPriceState: DataValueState;
  rawQuantityText?: string;
  rawUnitPriceText?: string;
  sheetName?: string;
  cellRef?: string;
  promptInjectionFlags?: string[];
  duplicateCodeOccurrence?: number;
}

/**
 * Contrato estricto de salida de cada observación (Sección 13 — 30 campos).
 * Usa null para valores desconocidos; nunca sustituye desconocido por cero.
 */
export interface AuditObservationV2 {
  observation_id: string;
  project_id: string;
  audit_id: string;
  rule_id: string;
  tipo_observacion: ObservationTypeV2;
  estado_verificacion: ObservationVerificationStatus;
  severidad: ObservationSeverityV2;
  codigo_original_partida: string | null;
  codigo_normativo_asociado: string | null;
  descripcion: string;
  especialidad: string | null;
  documento_referencia: string | null;
  documento_comparado: string | null;
  pagina_o_fila_referencia: string | null;
  pagina_o_fila_comparada: string | null;
  unidad: string | null;
  cantidad_referencia: number | null;
  cantidad_presupuestada: number | null;
  precio_unitario_documentado: number | null;
  diferencia: number | null; // ΔQ = Qp - Qr
  variacion_porcentual: number | null; // (ΔQ / Qr) * 100 cuando Qr > 0
  impacto_economico: number | null; // ΔQ * Pp (signado) o null si no cuantificable
  formula_aplicada: string | null;
  norma: string | null;
  version_normativa: string | null;
  numeral: string | null;
  pagina_normativa: number | null;
  evidencia_textual: string;
  url_oficial: string | null;
  recomendacion: string;
  limitaciones: string;
  necesidad_revision_profesional: boolean;
  evidencia_validada: boolean;
}

/**
 * Desglose económico determinista separado (Sección 09).
 */
export interface EconomicBreakdownV2 {
  currency: 'PEN';
  excesos_cuantificados: number; // Suma de ΔQ * Pp donde ΔQ > 0
  deficits_cuantificados: number; // Suma de |ΔQ| * Pp donde ΔQ < 0
  impacto_neto: number; // excesos - deficits (suma signada ΔQ * Pp)
  exposicion_economica_absoluta: number; // excesos + deficits
  impacto_por_precio: number | null; // Suma de Qr * (Pp - Pr) cuando existen Pr documentados
  impacto_combinado: number | null; // Suma de (Qp * Pp) - (Qr * Pr) cuando existen Pr documentados
  partidas_omitidas_sin_precio: number;
  impactos_no_cuantificables: number;
  parciales_inconsistentes: number;
  nota_metodologica: string;
}

/**
 * Indicadores diferenciados de auditoría (Sección 15 — cero porcentajes ficticios).
 */
export interface AuditIndicatorsV2 {
  /** C = (Reglas conformes / Reglas evaluadas con conclusión) × 100, o null si denominador = 0 */
  cumplimiento_reglas_evaluadas: number | null;
  /** K = (Reglas evaluadas con conclusión / Total de reglas aplicables identificadas) × 100, o null si denominador = 0 */
  cobertura_normativa: number | null;
  /** T = (Observaciones con evidencia validada / Total de observaciones) × 100, o null si denominador = 0 */
  trazabilidad_documental: number | null;
  reglas_conformes: number;
  reglas_incumplidas: number;
  reglas_evaluadas_con_conclusion: number;
  reglas_no_verificables: number;
  reglas_aplicabilidad_indeterminada: number;
  total_reglas_aplicables: number;
  observaciones_totales: number;
  observaciones_con_evidencia_validada: number;
  observaciones_pendientes_revision: number;
  observaciones_criticas: number;
  advertencia_alcance: string;
}

export interface ClassificationMetrics {
  tp: number;
  fp: number;
  fn: number;
  precision: number | null; // VP / (VP + FP)
  recall: number | null; // VP / (VP + FN)
  f1: number | null; // 2 * P * R / (P + R)
  sampleSize: number;
}

export interface ShieldDocumentaryRisk {
  id: string;
  category:
    | 'seguridad_y_salud'
    | 'informacion_tecnica_ausente'
    | 'contradiccion_documental'
    | 'unidades_incompatibles'
    | 'cantidades_inconsistentes'
    | 'presupuesto_incompleto'
    | 'precios_sin_sustento'
    | 'inyeccion_o_integridad';
  severity: ObservationSeverityV2;
  title: string;
  detail: string;
  evidenceRefs: string[];
  normativeCode: string | null;
  limitation: string;
  requiresProfessionalReview: true;
}

export interface ZeroAuditV2Result {
  auditId: string;
  idempotencyKey: string;
  context: ProjectAuditContext;
  policy: DecimalPolicy;
  observations: AuditObservationV2[];
  economic: EconomicBreakdownV2;
  indicators: AuditIndicatorsV2;
  shieldDocumentaryRisks: ShieldDocumentaryRisk[];
  /** Backward-compatible v1 views so existing UI & tests stay 100% functional */
  findings: Finding[];
  normativeAudit: NormativeComplianceReport;
  counts: {
    filesProcessed: number;
    filesWithErrors: number;
    specItemsExtracted: number;
    budgetItemsExtracted: number;
    comparableItems: number;
    ambiguousItems: number;
    unmatchedItems: number;
    excessCount: number;
    deficitCount: number;
    possibleOmissionsCount: number;
    incompatibleUnitsCount: number;
    duplicateCodesCount: number;
    groupingsDetectedCount: number;
    promptInjectionFlagsCount: number;
  };
  normativeVersionsUsed: {
    id: string;
    code: string;
    version: string;
    status: string;
    url: string;
  }[];
  limitations: string[];
  createdAt: string;
  durationMs: number;
}

export interface UnitConversionResult {
  compatible: boolean;
  sameUnit: boolean;
  dimensionA: string;
  dimensionB: string;
  factorBtoA: number | null; // Multiply value in B by factorBtoA to express in A
  convertedBudgetQty: number | null;
  reason: string;
}

export interface ExtendedUnitInfo {
  canonical: CanonicalUnit | 'cm' | 'mm' | 'cm2' | 'cm3' | 'g' | 't';
  dimension:
    | 'longitud'
    | 'superficie'
    | 'volumen'
    | 'masa'
    | 'cantidad'
    | 'global'
    | 'punto'
    | 'juego'
    | 'volumen_comercial'
    | 'empaque'
    | 'desconocida';
  toBaseFactor: number; // Base: m, m2, m3, kg, und, glb, pto, jgo, gal, bol
  displayLabel: string;
}

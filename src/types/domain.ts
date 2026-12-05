export type ModuleKind = 'zero' | 'shield';

export type ReviewStatus = 'pendiente' | 'revisado' | 'descartado';

export type CanonicalUnit =
  | 'und'
  | 'm2'
  | 'm3'
  | 'ml'
  | 'kg'
  | 'glb'
  | 'pto'
  | 'jgo'
  | 'gal'
  | 'bol'
  | 'unknown';

export type ZeroFindingCategory =
  | 'deficit'
  | 'exceso'
  | 'conforme'
  | 'unidad_incompatible'
  | 'partida_ambigua'
  | 'sin_correspondencia_presupuesto'
  | 'sin_correspondencia_especificacion';

export type ShieldUrgencyLevel =
  | 'peligro_inmediato'
  | 'inspeccion_prioritaria'
  | 'evaluacion_programada'
  | 'monitoreo_preventivo';

export type FindingCategory = ZeroFindingCategory | ShieldUrgencyLevel;

export interface SourceLocation {
  fileName: string;
  documentRole: 'especificacion' | 'presupuesto' | 'fotografia';
  page?: number;
  row?: number;
  excerpt: string;
}

export interface ExtractedLineItem {
  id: string;
  code?: string;
  name: string;
  description?: string;
  quantity: number;
  unitRaw: string;
  unitCanonical: CanonicalUnit;
  unitPrice?: number;
  source: SourceLocation;
  extractionConfidence: number; // 0 to 1
}

export interface FindingQuantities {
  required?: number;
  budgeted?: number;
  unitRequired?: string;
  unitBudgeted?: string;
  canonicalUnit?: CanonicalUnit;
  difference?: number; // required - budgeted
}

export interface FindingCalculation {
  formula: string;
  difference?: number;
  unitPrice?: number;
  estimatedImpact?: number;
  currency: 'PEN';
  isEstimated: boolean;
}

export interface NormativeReference {
  id: string;
  code: string;
  title: string;
  authority: string;
  scopeSummary: string;
  verificationNote: string;
  url?: string;
}

export interface NormativeComplianceIssue {
  id: string;
  severity: 'critica' | 'alerta' | 'conforme';
  oeCode: string;
  normaPage: number;
  title: string;
  detail: string;
  recommendation: string;
  relatedItemName?: string;
}

export interface NormativeComplianceReport {
  normaTitle: string;
  checkedItems: number;
  unitCompliantCount: number;
  complianceScore: number; // 0 to 100
  issues: NormativeComplianceIssue[];
}

/**
 * Contrato común de hallazgo (Sección 07 del manual RUMINEXO AI)
 * Compartido entre RUMI ZERO y RUMI SHIELD para trazabilidad uniforme.
 */
export interface Finding {
  id: string;
  ownerUid: string;
  projectId: string;
  runId: string;
  module: ModuleKind;
  category: FindingCategory;
  title: string;
  severity: 'alta' | 'media' | 'baja' | 'info';
  requiresHumanReview: boolean;
  sources: SourceLocation[];
  evidenceSummary: string;
  quantities?: FindingQuantities;
  calculation?: FindingCalculation;
  normativeSources: NormativeReference[];
  limitation: string;
  suggestedAction: string;
  status: ReviewStatus;
  reviewerNote?: string;
  photoPreviewUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  ownerUid: string;
  code: string;
  name: string;
  location: string;
  type: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentMetadata {
  id: string;
  ownerUid: string;
  projectId: string;
  fileName: string;
  fileType: 'pdf' | 'csv' | 'xlsx';
  role: 'especificacion' | 'presupuesto';
  sizeBytes: number;
  pageCount?: number;
  rowCount?: number;
  extractedCount: number;
  extractionEngine: 'gemini-ai-logic' | 'parser-determinista';
  createdAt: string;
}

export interface ZeroAuditRun {
  id: string;
  ownerUid: string;
  projectId: string;
  specDocument: DocumentMetadata;
  budgetDocument: DocumentMetadata;
  specItems: ExtractedLineItem[];
  budgetItems: ExtractedLineItem[];
  findingIds: string[];
  summary: {
    totalCompared: number;
    deficits: number;
    surpluses: number;
    matches: number;
    incompatibleUnits: number;
    unmatchedOrAmbiguous: number;
    estimatedTotalImpact: number;
    traceablePercent: number;
    durationMs: number;
  };
  engineUsed: 'gemini-ai-logic' | 'parser-determinista';
  warnings: string[];
  normativeAudit?: NormativeComplianceReport;
  v2?: import('@/core/engine/types').ZeroAuditV2Result;
  createdAt: string;
}

export interface ShieldQuestionnaire {
  elementType:
    | 'muro_portante'
    | 'tabique'
    | 'columna'
    | 'viga'
    | 'losa_techo'
    | 'piso_cimentacion'
    | 'desconocido';
  material: 'albanileria_ladrillo' | 'concreto_armado' | 'adobe_tapial' | 'mixto_drywall' | 'desconocido';
  buildingAge: 'menor_5' | 'entre_5_15' | 'entre_15_30' | 'mayor_30' | 'desconocida';
  onsetAndEvolution:
    | 'tras_sismo_o_lluvia'
    | 'creciendo_progresivamente'
    | 'estable_sin_cambios'
    | 'desconocida';
  locationContext: string;
  additionalNotes: string;
  immediateDangerSignals: {
    activeDetachment: boolean; // Desprendimiento activo de concreto/ladrillo
    visibleTiltOrDeformation: boolean; // Inclinación o desplome visible
    crackingSounds: boolean; // Sonidos o crujidos recientes
    primaryColumnOrBeamDamage: boolean; // Daño severo en columna o viga principal
    severeDampWithExposedRebar: boolean; // Humedad intensa con acero expuesto oxidado
  };
}

export interface ShieldObservationResult {
  visibleObservations: string[];
  missingInformation: string[];
  preliminaryOrientation: string;
  urgencyLevel: ShieldUrgencyLevel;
  recommendedActions: string[];
  limitations: string[];
  normativeIds: string[];
  confidenceNote: string;
}

export interface ShieldInspection {
  id: string;
  ownerUid: string;
  projectId: string;
  title: string;
  photoName: string;
  photoPreviewUrl: string;
  isSyntheticSample: boolean;
  questionnaire: ShieldQuestionnaire;
  observation: ShieldObservationResult;
  immediateDangerTriggered: boolean;
  emergencyBannerMessage?: string;
  findingId: string;
  engineUsed: 'gemini-ai-logic' | 'reglas-locales-demo';
  durationMs: number;
  createdAt: string;
}

export interface ActionItem {
  id: string;
  ownerUid: string;
  projectId: string;
  findingId?: string;
  module: ModuleKind;
  type: 'solicitud_aclaracion_rfi' | 'inspeccion_profesional' | 'alerta_seguridad';
  title: string;
  recipient: string;
  body: string;
  status: 'borrador' | 'enviado' | 'resuelto';
  createdAt: string;
}

export interface ConsolidatedReport {
  id: string;
  ownerUid: string;
  projectId: string;
  title: string;
  generatedAt: string;
  zeroFindingsCount: number;
  shieldFindingsCount: number;
  pendingCount: number;
  estimatedImpactPen: number;
  markdownContent: string;
}

export interface AppRuntimeStatus {
  firebaseConfigured: boolean;
  aiLogicAvailable: boolean;
  authMode: 'firebase-anonymous' | 'local-demo';
  uid: string;
  modelName: string;
  appCheckActive: boolean;
}

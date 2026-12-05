import { matchNormaCatalogEntry, buildNormativeRefForCatalogEntry } from '@/core/rules/metradosNorma';
import { getZeroNormativeReferences } from '@/core/rules/normativeSources';
import { formatCanonicalUnit } from '@/core/rules/units';
import type {
  ExtractedLineItem,
  Finding,
  NormativeComplianceIssue,
  NormativeComplianceReport,
  NormativeReference,
} from '@/types/domain';
import { createId, formatPen, formatQuantity } from '@/utils/format';
import {
  aggregateEconomicBreakdown,
  calculateDeterministicComparison,
  type DeterministicItemCalcOutput,
} from './calculationEngine';
import { validateObservationsEvidence } from './evidenceValidator';
import { matchItemsV2 } from './itemMatching';
import { computeAuditIndicatorsV2 } from './metricsEngine';
import { OFFICIAL_NORMATIVE_LIBRARY } from './regulatoryLibrary';
import { runRegulatoryRuleEngineV2 } from './regulatoryRuleEngine';
import {
  computeDeterministicIdempotencyKey,
  scanAndNeutralizeUntrustedText,
} from './securityGuard';
import { evaluateDocumentaryShieldRisks } from './shieldDocumentRisks';
import {
  DEFAULT_DECIMAL_POLICY,
  type AuditObservationV2,
  type DecimalPolicy,
  type NormalizedLineItem,
  type ProjectAuditContext,
  type ZeroAuditV2Result,
} from './types';
import { evaluateUnitCompatibilityAndConvert, resolveUnitDimension } from './unitValidation';

export interface OrchestratorInputV2 {
  ownerUid: string;
  projectId: string;
  runId?: string;
  specItems: (ExtractedLineItem | NormalizedLineItem)[];
  budgetItems: (ExtractedLineItem | NormalizedLineItem)[];
  context?: Partial<ProjectAuditContext>;
  policy?: Partial<DecimalPolicy>;
  filesProcessed?: number;
  filesWithErrors?: number;
  durationMs?: number;
  /** Optional cache of previously completed audits keyed by idempotencyKey for exact reproducibility */
  previousResultsByKey?: Map<string, ZeroAuditV2Result>;
}

function toNormalizedItem(item: ExtractedLineItem | NormalizedLineItem): NormalizedLineItem {
  const scan = scanAndNeutralizeUntrustedText(`${item.name} ${item.description ?? ''} ${item.source.excerpt}`);
  const isAlreadyNorm = 'quantityState' in item;
  const catalogMatch = matchNormaCatalogEntry(item.name, item.code);

  const qtyState = isAlreadyNorm
    ? item.quantityState
    : Number.isFinite(item.quantity)
      ? item.quantity === 0
        ? 'cero'
        : 'confirmado'
      : 'ausente';

  const priceState = isAlreadyNorm
    ? item.unitPriceState
    : item.unitPrice !== undefined && Number.isFinite(item.unitPrice)
      ? item.unitPrice === 0
        ? 'cero'
        : 'confirmado'
      : 'ausente';

  return {
    ...item,
    name: scan.flagged ? scanAndNeutralizeUntrustedText(item.name).sanitizedText : item.name,
    specialty: isAlreadyNorm && item.specialty ? item.specialty : catalogMatch?.specialty ?? 'General',
    normativeCode: isAlreadyNorm && item.normativeCode !== undefined ? item.normativeCode : catalogMatch?.oeCode ?? null,
    currency: isAlreadyNorm && item.currency ? item.currency : 'PEN',
    declaredPartial: isAlreadyNorm ? item.declaredPartial ?? null : null,
    quantityState: qtyState,
    unitPriceState: priceState,
    promptInjectionFlags: scan.flagged
      ? Array.from(new Set([...(isAlreadyNorm ? item.promptInjectionFlags ?? [] : []), ...scan.matches.map((m) => m.description)]))
      : isAlreadyNorm
        ? item.promptInjectionFlags
        : undefined,
  };
}

function locString(item: NormalizedLineItem | null | undefined): string | null {
  if (!item) return null;
  if (item.sheetName && item.cellRef) return `${item.sheetName}!${item.cellRef}`;
  if (item.source.page) return `pág. ${item.source.page}`;
  if (item.source.row) return `fila ${item.source.row}`;
  return null;
}

function resolveItemNorms(baseNorms: NormativeReference[], item: NormalizedLineItem): NormativeReference[] {
  const entry = matchNormaCatalogEntry(item.name, item.code);
  if (!entry) return baseNorms;
  return [buildNormativeRefForCatalogEntry(entry), ...baseNorms];
}

/**
 * Orquestador Principal OBRA ZERO ENGINE V2.0 (Sección 19).
 * 100% determinista, independiente de cualquier proveedor de IA, idempotente ante reprocesamiento,
 * con contrato estricto de 30 campos, validación dimensional, control normativo versionado,
 * validador automático de citas e indicadores diferenciados (C, K, T).
 */
export function runAuditOrchestratorV2(input: OrchestratorInputV2): ZeroAuditV2Result {
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const now = new Date().toISOString();

  const context: ProjectAuditContext = {
    projectId: input.projectId,
    organizationId: input.context?.organizationId,
    nature: input.context?.nature ?? 'privado',
    category: input.context?.category ?? 'edificacion',
    budgetScope: input.context?.budgetScope ?? (input.budgetItems.length >= 6 ? 'completo' : 'parcial'),
    projectDateIso: input.context?.projectDateIso ?? now.slice(0, 10),
    locationDepartment: input.context?.locationDepartment ?? 'Lima',
    requireOfficialOeCoding: input.context?.requireOfficialOeCoding ?? false,
    complementaryDocumentNames: input.context?.complementaryDocumentNames ?? [],
    hasComplementarySafetyDoc: input.context?.hasComplementarySafetyDoc ?? false,
  };

  const policy: DecimalPolicy = {
    ...DEFAULT_DECIMAL_POLICY,
    ...(input.policy ?? {}),
  };

  // Normalize all items & scan for prompt injections
  const specItems = input.specItems.map(toNormalizedItem);
  const budgetItems = input.budgetItems.map(toNormalizedItem);

  // Deterministic idempotency fingerprint (prevents duplicate records on identical re-runs!)
  const fingerprintPayload = JSON.stringify({
    p: context.projectId,
    n: context.nature,
    c: context.category,
    s: context.budgetScope,
    d: context.projectDateIso,
    spec: specItems.map((i) => [i.code ?? '', i.name, i.quantity, i.quantityState, i.unitRaw]),
    bud: budgetItems.map((i) => [
      i.code ?? '',
      i.name,
      i.quantity,
      i.quantityState,
      i.unitRaw,
      i.unitPrice ?? null,
      i.declaredPartial ?? null,
    ]),
  });
  const idempotencyKey = computeDeterministicIdempotencyKey(fingerprintPayload);

  if (input.previousResultsByKey?.has(idempotencyKey)) {
    return input.previousResultsByKey.get(idempotencyKey)!;
  }

  const auditId = input.runId ?? idempotencyKey;
  const metradosNorm = OFFICIAL_NORMATIVE_LIBRARY['MVCS-RD-073-2010'];
  const baseNorms = getZeroNormativeReferences();

  const observations: AuditObservationV2[] = [];
  const findings: Finding[] = [];
  const itemCalcs: DeterministicItemCalcOutput[] = [];
  let obsSeq = 1;
  const nextObsId = (tag: string) => `${auditId}-${tag}-${obsSeq++}`;

  // Track duplicate codes & prompt injection flags explicitly
  let duplicateCodesCount = 0;
  let promptInjectionFlagsCount = 0;

  const checkDuplicatesAndInjections = (items: NormalizedLineItem[], docRole: 'especificacion' | 'presupuesto') => {
    const seen = new Map<string, number>();
    for (const it of items) {
      if (it.code) {
        const key = it.code.trim().toUpperCase();
        const prev = seen.get(key) ?? 0;
        seen.set(key, prev + 1);
        if (prev >= 1) {
          duplicateCodesCount++;
          observations.push({
            observation_id: nextObsId('dup'),
            project_id: context.projectId,
            audit_id: auditId,
            rule_id: 'RULE-DATA-DUPLICATE-CODE',
            tipo_observacion: 'duplicado_codigo',
            estado_verificacion: 'REQUIERE_REVISION',
            severidad: 'MEDIA',
            codigo_original_partida: it.code,
            codigo_normativo_asociado: it.normativeCode ?? null,
            descripcion: `Código de partida duplicado "${it.code}" en ${docRole === 'especificacion' ? 'Especificación' : 'Presupuesto'} ("${it.name}")`,
            especialidad: it.specialty ?? null,
            documento_referencia: docRole === 'especificacion' ? it.source.fileName : null,
            documento_comparado: docRole === 'presupuesto' ? it.source.fileName : null,
            pagina_o_fila_referencia: docRole === 'especificacion' ? locString(it) : null,
            pagina_o_fila_comparada: docRole === 'presupuesto' ? locString(it) : null,
            unidad: it.unitRaw,
            cantidad_referencia: docRole === 'especificacion' ? it.quantity : null,
            cantidad_presupuestada: docRole === 'presupuesto' ? it.quantity : null,
            precio_unitario_documentado: it.unitPrice ?? null,
            diferencia: null,
            variacion_porcentual: null,
            impacto_economico: null,
            formula_aplicada: null,
            norma: metradosNorm.code,
            version_normativa: metradosNorm.approvalDocument,
            numeral: 'Organización de partidas',
            pagina_normativa: 5,
            evidencia_textual: it.source.excerpt,
            url_oficial: metradosNorm.officialUrl,
            recomendacion: 'Confirmar si las filas repetidas corresponden a tramos distintos que deben consolidarse o a una duplicación accidental.',
            limitaciones: 'OBRA ZERO nunca contabiliza dos veces una misma correspondencia sin validación profesional.',
            necesidad_revision_profesional: true,
            evidencia_validada: true,
          });
        }
      }

      if (it.promptInjectionFlags && it.promptInjectionFlags.length > 0) {
        promptInjectionFlagsCount += it.promptInjectionFlags.length;
        observations.push({
          observation_id: nextObsId('inj'),
          project_id: context.projectId,
          audit_id: auditId,
          rule_id: 'RULE-SEC-PROMPT-INJECTION',
          tipo_observacion: 'inyeccion_prompt_detectada',
          estado_verificacion: 'REQUIERE_REVISION',
          severidad: 'ALTA',
          codigo_original_partida: it.code ?? null,
          codigo_normativo_asociado: null,
          descripcion: `Texto con patrón de instrucción embebida neutralizado en "${it.source.fileName}"`,
          especialidad: 'Seguridad documental',
          documento_referencia: docRole === 'especificacion' ? it.source.fileName : null,
          documento_comparado: docRole === 'presupuesto' ? it.source.fileName : null,
          pagina_o_fila_referencia: docRole === 'especificacion' ? locString(it) : null,
          pagina_o_fila_comparada: docRole === 'presupuesto' ? locString(it) : null,
          unidad: null,
          cantidad_referencia: null,
          cantidad_presupuestada: null,
          precio_unitario_documentado: null,
          diferencia: null,
          variacion_porcentual: null,
          impacto_economico: null,
          formula_aplicada: null,
          norma: null,
          version_normativa: null,
          numeral: null,
          pagina_normativa: null,
          evidencia_textual: `Patrones neutralizados: ${it.promptInjectionFlags.join('; ')} | Origen: ${locString(it) ?? it.source.fileName}`,
          url_oficial: null,
          recomendacion: 'Revisar la procedencia e integridad del archivo antes de validar el expediente.',
          limitaciones: 'El texto malicioso fue tratado estrictamente como datos y no alteró ninguna regla ni cálculo.',
          necesidad_revision_profesional: true,
          evidencia_validada: true,
        });
      }
    }
  };

  checkDuplicatesAndInjections(specItems, 'especificacion');
  checkDuplicatesAndInjections(budgetItems, 'presupuesto');

  // Execute multi-stage matching (zero double-counting!)
  const { decisions, unmatchedBudgetItems, groupings } = matchItemsV2(specItems, budgetItems);

  let comparableItems = 0;
  let ambiguousItems = 0;
  let unmatchedItems = 0;
  let excessCount = 0;
  let deficitCount = 0;
  let possibleOmissionsCount = 0;
  let incompatibleUnitsCount = 0;
  let omittedWithoutPriceCount = 0;
  let unquantifiableCount = 0;

  // Counters for backward-compatible v1 summary
  let v1Matches = 0;

  for (const spec of specItems) {
    const decision = decisions.get(spec.id) ?? { status: 'unmatched' as const };
    const matchedCatalog = matchNormaCatalogEntry(spec.name, spec.code);

    // Case A: Grouped items detected (Pass 3)
    if (decision.status === 'grouped' && decision.best) {
      ambiguousItems++;
      unquantifiableCount++;
      const bud = decision.best.budgetItem;
      observations.push({
        observation_id: nextObsId('grp'),
        project_id: context.projectId,
        audit_id: auditId,
        rule_id: 'RULE-MATCH-GROUPING',
        tipo_observacion: 'agrupacion_detectada',
        estado_verificacion: 'REQUIERE_REVISION',
        severidad: 'MEDIA',
        codigo_original_partida: spec.code ?? null,
        codigo_normativo_asociado: matchedCatalog?.oeCode ?? null,
        descripcion: `Posible agrupación: "${spec.name}" parece agrupada en "${bud.name}" en el presupuesto`,
        especialidad: spec.specialty ?? null,
        documento_referencia: spec.source.fileName,
        documento_comparado: bud.source.fileName,
        pagina_o_fila_referencia: locString(spec),
        pagina_o_fila_comparada: locString(bud),
        unidad: spec.unitRaw,
        cantidad_referencia: spec.quantityState === 'ausente' ? null : spec.quantity,
        cantidad_presupuestada: bud.quantityState === 'ausente' ? null : bud.quantity,
        precio_unitario_documentado: bud.unitPrice ?? null,
        diferencia: null,
        variacion_porcentual: null,
        impacto_economico: null,
        formula_aplicada: null,
        norma: metradosNorm.code,
        version_normativa: metradosNorm.approvalDocument,
        numeral: matchedCatalog?.oeCode ?? 'Correspondencia de partidas',
        pagina_normativa: matchedCatalog?.normaPage ?? 5,
        evidencia_textual: `Esp: "${spec.source.excerpt}" | Pres agrupada: "${bud.source.excerpt}"`,
        url_oficial: metradosNorm.officialUrl,
        recomendacion: 'Solicitar desagregado del presupuesto para verificar que todas las subpartidas estén efectivamente cubiertas.',
        limitaciones: 'No se declara omisión confirmada porque existen indicios de agrupación en otra partida del presupuesto.',
        necesidad_revision_profesional: true,
        evidencia_validada: true,
      });

      findings.push({
        id: createId('fnd-z'),
        ownerUid: input.ownerUid,
        projectId: context.projectId,
        runId: auditId,
        module: 'zero',
        category: 'partida_ambigua',
        title: `${spec.name} — posible agrupación en "${bud.name}"`,
        severity: 'media',
        requiresHumanReview: true,
        sources: [spec.source, bud.source],
        evidenceSummary: decision.reason ?? `Posible agrupación en "${bud.name}".`,
        quantities: {
          required: spec.quantityState === 'ausente' ? undefined : spec.quantity,
          budgeted: bud.quantityState === 'ausente' ? undefined : bud.quantity,
          unitRequired: spec.unitRaw,
          unitBudgeted: bud.unitRaw,
        },
        normativeSources: resolveItemNorms(baseNorms, spec),
        limitation: 'No se asume omisión cuando existe indicio de agrupación; confirmar con desagregado.',
        suggestedAction: `Confirmar mediante RFI si "${spec.name}" está incluida en "${bud.name}".`,
        status: 'pendiente',
        createdAt: now,
        updatedAt: now,
      });
      continue;
    }

    // Case B: Unmatched (Possible omission — respects partial budget!)
    if (decision.status === 'unmatched') {
      unmatchedItems++;
      possibleOmissionsCount++;
      omittedWithoutPriceCount++;
      const isPartial = context.budgetScope === 'parcial';

      observations.push({
        observation_id: nextObsId('omit'),
        project_id: context.projectId,
        audit_id: auditId,
        rule_id: 'RULE-MATCH-OMISSION',
        tipo_observacion: 'omision_partida',
        estado_verificacion: isPartial ? 'NO_VERIFICABLE' : 'POSIBLE_OMISION',
        severidad: isPartial ? 'MEDIA' : 'ALTA',
        codigo_original_partida: spec.code ?? null,
        codigo_normativo_asociado: matchedCatalog?.oeCode ?? null,
        descripcion: isPartial
          ? `${spec.name} — no hallada en extracto parcial de presupuesto`
          : `${spec.name} — posible omisión en presupuesto`,
        especialidad: spec.specialty ?? null,
        documento_referencia: spec.source.fileName,
        documento_comparado: budgetItems[0]?.source.fileName ?? null,
        pagina_o_fila_referencia: locString(spec),
        pagina_o_fila_comparada: null,
        unidad: spec.unitRaw,
        cantidad_referencia: spec.quantityState === 'ausente' ? null : spec.quantity,
        cantidad_presupuestada: null,
        precio_unitario_documentado: null,
        diferencia: null,
        variacion_porcentual: null,
        impacto_economico: null,
        formula_aplicada: null,
        norma: metradosNorm.code,
        version_normativa: metradosNorm.approvalDocument,
        numeral: matchedCatalog?.oeCode ?? 'Correspondencia documental',
        pagina_normativa: matchedCatalog?.normaPage ?? 5,
        evidencia_textual: spec.source.excerpt,
        url_oficial: metradosNorm.officialUrl,
        recomendacion: isPartial
          ? 'Cargar el presupuesto completo antes de confirmar si la partida fue omitida.'
          : `Emitir RFI para confirmar si "${spec.name}" fue omitida o está incluida en otra partida o subcontrato.`,
        limitaciones:
          'Sin precio unitario documentado el impacto es No cuantificable. La partida podría estar agrupada o en un anexo complementario.',
        necesidad_revision_profesional: true,
        evidencia_validada: true,
      });

      findings.push({
        id: createId('fnd-z'),
        ownerUid: input.ownerUid,
        projectId: context.projectId,
        runId: auditId,
        module: 'zero',
        category: 'sin_correspondencia_presupuesto',
        title: `${spec.name} — sin partida equivalente en presupuesto`,
        severity: isPartial ? 'media' : 'alta',
        requiresHumanReview: true,
        sources: [spec.source],
        evidenceSummary: `Especificación indica ${spec.quantityState === 'ausente' ? 'cantidad no declarada' : `${formatQuantity(spec.quantity)} ${formatCanonicalUnit(spec.unitCanonical, spec.unitRaw)}`}, sin partida equivalente en el presupuesto cargado.`,
        quantities: {
          required: spec.quantityState === 'ausente' ? undefined : spec.quantity,
          budgeted: 0,
          unitRequired: spec.unitRaw,
          canonicalUnit: spec.unitCanonical,
          difference: spec.quantityState === 'ausente' ? undefined : spec.quantity,
        },
        normativeSources: resolveItemNorms(baseNorms, spec),
        limitation:
          'La partida podría estar agrupada bajo otra denominación o en un presupuesto complementario. Confirmar antes de emitir adicional.',
        suggestedAction: `Emitir Solicitud de Aclaración (RFI) para verificar si "${spec.name}" fue omitida del presupuesto o agrupada en otra partida.`,
        status: 'pendiente',
        createdAt: now,
        updatedAt: now,
      });
      continue;
    }

    // Case C: Ambiguous match
    if (decision.status === 'ambiguous' || !decision.best) {
      ambiguousItems++;
      unquantifiableCount++;
      const bud = decision.best?.budgetItem ?? null;

      observations.push({
        observation_id: nextObsId('amb'),
        project_id: context.projectId,
        audit_id: auditId,
        rule_id: 'RULE-MATCH-AMBIGUOUS',
        tipo_observacion: 'emparejamiento_ambiguo',
        estado_verificacion: 'REQUIERE_REVISION',
        severidad: decision.best?.techMismatch.hasMismatch ? 'ALTA' : 'MEDIA',
        codigo_original_partida: spec.code ?? null,
        codigo_normativo_asociado: matchedCatalog?.oeCode ?? null,
        descripcion: `${spec.name} — correspondencia ambigua o alcance técnico distinto`,
        especialidad: spec.specialty ?? null,
        documento_referencia: spec.source.fileName,
        documento_comparado: bud?.source.fileName ?? null,
        pagina_o_fila_referencia: locString(spec),
        pagina_o_fila_comparada: locString(bud),
        unidad: spec.unitRaw,
        cantidad_referencia: spec.quantityState === 'ausente' ? null : spec.quantity,
        cantidad_presupuestada: bud && bud.quantityState !== 'ausente' ? bud.quantity : null,
        precio_unitario_documentado: bud?.unitPrice ?? null,
        diferencia: null,
        variacion_porcentual: null,
        impacto_economico: null,
        formula_aplicada: null,
        norma: metradosNorm.code,
        version_normativa: metradosNorm.approvalDocument,
        numeral: matchedCatalog?.oeCode ?? 'Correspondencia documental',
        pagina_normativa: matchedCatalog?.normaPage ?? 5,
        evidencia_textual: bud
          ? `Esp: "${spec.source.excerpt}" | Candidata Pres: "${bud.source.excerpt}"`
          : spec.source.excerpt,
        url_oficial: metradosNorm.officialUrl,
        recomendacion: 'Revisar manualmente ambas partidas y confirmar correspondencia técnica antes de calcular.',
        limitaciones: 'OBRA ZERO bloquea el cálculo automático ante ambigüedad o especificaciones técnicas distintas.',
        necesidad_revision_profesional: true,
        evidencia_validada: true,
      });

      findings.push({
        id: createId('fnd-z'),
        ownerUid: input.ownerUid,
        projectId: context.projectId,
        runId: auditId,
        module: 'zero',
        category: 'partida_ambigua',
        title: `${spec.name} — correspondencia ambigua (revisión requerida)`,
        severity: 'media',
        requiresHumanReview: true,
        sources: bud ? [spec.source, bud.source] : [spec.source],
        evidenceSummary: decision.reason ?? `Correspondencia ambigua para "${spec.name}".`,
        quantities: {
          required: spec.quantityState === 'ausente' ? undefined : spec.quantity,
          budgeted: bud?.quantity,
          unitRequired: spec.unitRaw,
          unitBudgeted: bud?.unitRaw,
        },
        normativeSources: resolveItemNorms(baseNorms, spec),
        limitation: 'No se realizan cálculos automáticos cuando el emparejamiento es ambiguo.',
        suggestedAction: 'Confirmar manualmente si ambas partidas comparten alcance técnico.',
        status: 'pendiente',
        createdAt: now,
        updatedAt: now,
      });
      continue;
    }

    // Matched spec + budget item!
    const budget = decision.best.budgetItem;

    // Check missing / ambiguous / illegible quantities BEFORE calculating (Rule 12 & Section 07!)
    if (
      spec.quantityState === 'ausente' ||
      spec.quantityState === 'ilegible' ||
      spec.quantityState === 'ambiguo' ||
      budget.quantityState === 'ausente' ||
      budget.quantityState === 'ilegible' ||
      budget.quantityState === 'ambiguo'
    ) {
      unquantifiableCount++;
      observations.push({
        observation_id: nextObsId('data'),
        project_id: context.projectId,
        audit_id: auditId,
        rule_id: 'RULE-DATA-COMPLETENESS',
        tipo_observacion: 'dato_ausente_o_ambiguo',
        estado_verificacion: 'NO_VERIFICABLE',
        severidad: 'MEDIA',
        codigo_original_partida: spec.code ?? budget.code ?? null,
        codigo_normativo_asociado: matchedCatalog?.oeCode ?? null,
        descripcion: `${spec.name} — cantidad ${spec.quantityState !== 'confirmado' && spec.quantityState !== 'cero' ? `de especificación (${spec.quantityState})` : `de presupuesto (${budget.quantityState})`} no verificable`,
        especialidad: spec.specialty ?? null,
        documento_referencia: spec.source.fileName,
        documento_comparado: budget.source.fileName,
        pagina_o_fila_referencia: locString(spec),
        pagina_o_fila_comparada: locString(budget),
        unidad: spec.unitRaw,
        cantidad_referencia: spec.quantityState === 'confirmado' || spec.quantityState === 'cero' ? spec.quantity : null,
        cantidad_presupuestada: budget.quantityState === 'confirmado' || budget.quantityState === 'cero' ? budget.quantity : null,
        precio_unitario_documentado: budget.unitPrice ?? null,
        diferencia: null,
        variacion_porcentual: null,
        impacto_economico: null,
        formula_aplicada: null,
        norma: null,
        version_normativa: null,
        numeral: null,
        pagina_normativa: null,
        evidencia_textual: `Esp: "${spec.source.excerpt}" | Pres: "${budget.source.excerpt}"`,
        url_oficial: null,
        recomendacion: 'Confirmar la cantidad numérica exacta en el expediente fuente; la ausencia de cantidad no se asume igual a cero.',
        limitaciones: 'No verificable con la documentación disponible.',
        necesidad_revision_profesional: true,
        evidencia_validada: true,
      });

      findings.push({
        id: createId('fnd-z'),
        ownerUid: input.ownerUid,
        projectId: context.projectId,
        runId: auditId,
        module: 'zero',
        category: 'partida_ambigua',
        title: `${spec.name} — dato cuantitativo ausente o ambiguo`,
        severity: 'media',
        requiresHumanReview: true,
        sources: [spec.source, budget.source],
        evidenceSummary: 'Cantidad ausente, ilegible o ambigua en uno de los documentos; no se sustituye por cero.',
        normativeSources: resolveItemNorms(baseNorms, spec),
        limitation: 'No verificable sin confirmación numérica en documento original.',
        suggestedAction: 'Confirmar el metrado en planos o planilla original antes de calcular.',
        status: 'pendiente',
        createdAt: now,
        updatedAt: now,
      });
      continue;
    }

    // Dimensional Unit Compatibility Check (Section 10!)
    const unitCheck = evaluateUnitCompatibilityAndConvert(spec.unitRaw, budget.unitRaw, budget.quantity);
    if (!unitCheck.compatible || unitCheck.convertedBudgetQty === null) {
      incompatibleUnitsCount++;
      unquantifiableCount++;

      observations.push({
        observation_id: nextObsId('unit'),
        project_id: context.projectId,
        audit_id: auditId,
        rule_id: 'RULE-UNIT-DIMENSION',
        tipo_observacion: 'unidad_incompatible',
        estado_verificacion: 'NO_CONFORME_DOCUMENTAL_VERIFICADO',
        severidad: 'ALTA',
        codigo_original_partida: spec.code ?? budget.code ?? null,
        codigo_normativo_asociado: matchedCatalog?.oeCode ?? null,
        descripcion: `${spec.name} — unidades dimensionalmente incompatibles (${spec.unitRaw} vs ${budget.unitRaw})`,
        especialidad: spec.specialty ?? null,
        documento_referencia: spec.source.fileName,
        documento_comparado: budget.source.fileName,
        pagina_o_fila_referencia: locString(spec),
        pagina_o_fila_comparada: locString(budget),
        unidad: `${spec.unitRaw} vs ${budget.unitRaw}`,
        cantidad_referencia: spec.quantity,
        cantidad_presupuestada: budget.quantity,
        precio_unitario_documentado: budget.unitPrice ?? null,
        diferencia: null,
        variacion_porcentual: null,
        impacto_economico: null,
        formula_aplicada: null,
        norma: metradosNorm.code,
        version_normativa: metradosNorm.approvalDocument,
        numeral: matchedCatalog?.oeCode ?? 'Compatibilidad dimensional',
        pagina_normativa: matchedCatalog?.normaPage ?? 5,
        evidencia_textual: `Esp: "${spec.source.excerpt}" | Pres: "${budget.source.excerpt}"`,
        url_oficial: metradosNorm.officialUrl,
        recomendacion: `Solicitar APU o rendimiento documentado para "${spec.name}" y homogeneizar unidades antes de comparar costos.`,
        limitaciones: unitCheck.reason,
        necesidad_revision_profesional: true,
        evidencia_validada: true,
      });

      findings.push({
        id: createId('fnd-z'),
        ownerUid: input.ownerUid,
        projectId: context.projectId,
        runId: auditId,
        module: 'zero',
        category: 'unidad_incompatible',
        title: `${spec.name} — unidad incompatible (${spec.unitRaw} vs ${budget.unitRaw})`,
        severity: 'alta',
        requiresHumanReview: true,
        sources: [spec.source, budget.source],
        evidenceSummary: `La especificación indica ${formatQuantity(spec.quantity)} ${spec.unitRaw}, mientras que el presupuesto cotiza ${formatQuantity(budget.quantity)} ${budget.unitRaw}. No se calculó diferencia ni impacto.`,
        quantities: {
          required: spec.quantity,
          budgeted: budget.quantity,
          unitRequired: spec.unitRaw,
          unitBudgeted: budget.unitRaw,
        },
        normativeSources: resolveItemNorms(baseNorms, spec),
        limitation: unitCheck.reason,
        suggestedAction: `Solicitar el Análisis de Precio Unitario (APU) o rendimiento oficial para "${spec.name}" y homogeneizar la unidad.`,
        status: 'pendiente',
        createdAt: now,
        updatedAt: now,
      });
      continue;
    }

    // Compatible units (same unit OR exact same-dimension conversion e.g. 1 t = 1000 kg, 1 m = 100 cm)!
    comparableItems++;
    const refUnitInfo = resolveUnitDimension(spec.unitRaw);
    const effectiveBudgetPrice =
      budget.unitPrice !== undefined && unitCheck.factorBtoA !== null && unitCheck.factorBtoA > 0
        ? unitCheck.sameUnit
          ? budget.unitPrice
          : budget.unitPrice / unitCheck.factorBtoA
        : null;

    const calc = calculateDeterministicComparison({
      qr: spec.quantity,
      qp: unitCheck.convertedBudgetQty,
      pr: spec.unitPrice ?? null,
      pp: effectiveBudgetPrice,
      declaredPartial: budget.declaredPartial ?? null,
      unitLabel: refUnitInfo.displayLabel,
      policy,
    });
    itemCalcs.push(calc);

    // Emit partial arithmetic inconsistency observation if Qp * Pp != declaredPartial
    if (calc.partialCheck.checked && calc.partialCheck.consistent === false) {
      observations.push({
        observation_id: nextObsId('partial'),
        project_id: context.projectId,
        audit_id: auditId,
        rule_id: 'RULE-MATH-PARTIAL-CHECK',
        tipo_observacion: 'parcial_inconsistente',
        estado_verificacion: 'DISCREPANCIA_CUANTITATIVA',
        severidad: 'MEDIA',
        codigo_original_partida: budget.code ?? spec.code ?? null,
        codigo_normativo_asociado: matchedCatalog?.oeCode ?? null,
        descripcion: `Inconsistencia aritmética en parcial de "${budget.name}": calculado S/ ${calc.partialCheck.computedPartial?.toFixed(2)} vs declarado S/ ${calc.partialCheck.declaredPartial?.toFixed(2)}`,
        especialidad: budget.specialty ?? null,
        documento_referencia: null,
        documento_comparado: budget.source.fileName,
        pagina_o_fila_referencia: null,
        pagina_o_fila_comparada: locString(budget),
        unidad: budget.unitRaw,
        cantidad_referencia: null,
        cantidad_presupuestada: budget.quantity,
        precio_unitario_documentado: budget.unitPrice ?? null,
        diferencia: calc.partialCheck.discrepancy,
        variacion_porcentual: null,
        impacto_economico: calc.partialCheck.discrepancy,
        formula_aplicada: `${budget.quantity} × S/ ${budget.unitPrice?.toFixed(2)} = S/ ${calc.partialCheck.computedPartial?.toFixed(2)} (declarado: S/ ${calc.partialCheck.declaredPartial?.toFixed(2)})`,
        norma: null,
        version_normativa: null,
        numeral: null,
        pagina_normativa: null,
        evidencia_textual: budget.source.excerpt,
        url_oficial: null,
        recomendacion: 'Revisar fórmulas de multiplicación cantidad × precio unitario en la hoja del presupuesto.',
        limitaciones: `Evaluado con tolerancia de redondeo configurable de S/ ${policy.partialCheckTolerancePen.toFixed(2)}.`,
        necesidad_revision_profesional: true,
        evidencia_validada: true,
      });
    }

    if (calc.classification === 'coincidencia') {
      v1Matches++;
      observations.push({
        observation_id: nextObsId('ok'),
        project_id: context.projectId,
        audit_id: auditId,
        rule_id: 'RULE-MATH-QUANTITY',
        tipo_observacion: 'cantidad_conforme',
        estado_verificacion: 'CONFORME_EN_REGLA_EVALUADA',
        severidad: 'INFORMATIVA',
        codigo_original_partida: spec.code ?? budget.code ?? null,
        codigo_normativo_asociado: matchedCatalog?.oeCode ?? null,
        descripcion: `${spec.name} — metrado coincidente (${formatQuantity(spec.quantity)} ${refUnitInfo.displayLabel})`,
        especialidad: spec.specialty ?? null,
        documento_referencia: spec.source.fileName,
        documento_comparado: budget.source.fileName,
        pagina_o_fila_referencia: locString(spec),
        pagina_o_fila_comparada: locString(budget),
        unidad: refUnitInfo.displayLabel,
        cantidad_referencia: spec.quantity,
        cantidad_presupuestada: unitCheck.convertedBudgetQty,
        precio_unitario_documentado: effectiveBudgetPrice,
        diferencia: 0,
        variacion_porcentual: spec.quantity > 0 ? 0 : null,
        impacto_economico: effectiveBudgetPrice !== null ? 0 : null,
        formula_aplicada: calc.formulaText,
        norma: matchedCatalog ? metradosNorm.code : null,
        version_normativa: matchedCatalog ? metradosNorm.approvalDocument : null,
        numeral: matchedCatalog?.oeCode ?? null,
        pagina_normativa: matchedCatalog?.normaPage ?? null,
        evidencia_textual: `Esp: "${spec.source.excerpt}" | Pres: "${budget.source.excerpt}"`,
        url_oficial: matchedCatalog ? metradosNorm.officialUrl : null,
        recomendacion: 'Sin diferencia cuantitativa. Mantener control de especificaciones técnicas en obra.',
        limitaciones: 'La coincidencia cuantitativa no certifica seguridad estructural ni calidad de ejecución.',
        necesidad_revision_profesional: false,
        evidencia_validada: true,
      });

      findings.push({
        id: createId('fnd-z'),
        ownerUid: input.ownerUid,
        projectId: context.projectId,
        runId: auditId,
        module: 'zero',
        category: 'conforme',
        title: `${spec.name} — metrado conforme (${formatQuantity(spec.quantity)} ${refUnitInfo.displayLabel})`,
        severity: 'info',
        requiresHumanReview: false,
        sources: [spec.source, budget.source],
        evidenceSummary: `Cantidad coincidente${unitCheck.sameUnit ? '' : ` tras conversión dimensional exacta (${unitCheck.reason})`}: ${formatQuantity(spec.quantity)} ${refUnitInfo.displayLabel}.`,
        quantities: {
          required: spec.quantity,
          budgeted: unitCheck.convertedBudgetQty,
          unitRequired: refUnitInfo.displayLabel,
          unitBudgeted: refUnitInfo.displayLabel,
          canonicalUnit: spec.unitCanonical,
          difference: 0,
        },
        calculation: {
          formula: `${formatQuantity(spec.quantity)} − ${formatQuantity(unitCheck.convertedBudgetQty)} = 0 ${refUnitInfo.displayLabel}`,
          difference: 0,
          unitPrice: effectiveBudgetPrice ?? undefined,
          estimatedImpact: 0,
          currency: 'PEN',
          isEstimated: true,
        },
        normativeSources: resolveItemNorms(baseNorms, spec),
        limitation: 'La coincidencia cuantitativa no sustituye la verificación de calidad técnica ni especificaciones en obra.',
        suggestedAction: 'Sin alerta de diferencia cuantitativa. Mantener control de calidad estándar.',
        status: 'revisado',
        createdAt: now,
        updatedAt: now,
      });
      continue;
    }

    const isExcess = calc.classification === 'exceso';
    if (isExcess) excessCount++;
    else deficitCount++;

    const absDiff = Math.abs(calc.deltaQ ?? 0);
    const absImpact = calc.quantityImpact !== null ? Math.abs(calc.quantityImpact) : undefined;
    // Keep v1 sign convention in Finding.quantities.difference (required - budgeted) for 100% backward compat,
    // while V2 AuditObservationV2.diferencia strictly uses ΔQ = Qp - Qr per Section 09!
    const v1Diff = Number((spec.quantity - unitCheck.convertedBudgetQty).toFixed(4));

    observations.push({
      observation_id: nextObsId(isExcess ? 'exc' : 'def'),
      project_id: context.projectId,
      audit_id: auditId,
      rule_id: 'RULE-MATH-QUANTITY',
      tipo_observacion: isExcess ? 'cantidad_exceso' : 'cantidad_deficit',
      estado_verificacion: 'DISCREPANCIA_CUANTITATIVA',
      severidad:
        !isExcess || (calc.percentVariation !== null && Math.abs(calc.percentVariation) >= 20)
          ? 'ALTA'
          : 'MEDIA',
      codigo_original_partida: spec.code ?? budget.code ?? null,
      codigo_normativo_asociado: matchedCatalog?.oeCode ?? null,
      descripcion: isExcess
        ? `${spec.name} — exceso presupuestado de +${formatQuantity(absDiff)} ${refUnitInfo.displayLabel}`
        : `${spec.name} — déficit presupuestado de -${formatQuantity(absDiff)} ${refUnitInfo.displayLabel}`,
      especialidad: spec.specialty ?? null,
      documento_referencia: spec.source.fileName,
      documento_comparado: budget.source.fileName,
      pagina_o_fila_referencia: locString(spec),
      pagina_o_fila_comparada: locString(budget),
      unidad: refUnitInfo.displayLabel,
      cantidad_referencia: spec.quantity,
      cantidad_presupuestada: unitCheck.convertedBudgetQty,
      precio_unitario_documentado: effectiveBudgetPrice,
      diferencia: calc.deltaQ, // Strict Section 09: ΔQ = Qp - Qr
      variacion_porcentual: calc.percentVariation,
      impacto_economico: calc.quantityImpact, // Signed ΔQ × Pp or null
      formula_aplicada: calc.formulaText,
      norma: matchedCatalog ? metradosNorm.code : null,
      version_normativa: matchedCatalog ? metradosNorm.approvalDocument : null,
      numeral: matchedCatalog?.oeCode ?? null,
      pagina_normativa: matchedCatalog?.normaPage ?? null,
      evidencia_textual: `Esp: "${spec.source.excerpt}" | Pres: "${budget.source.excerpt}"`,
      url_oficial: matchedCatalog ? metradosNorm.officialUrl : null,
      recomendacion: isExcess
        ? `Verificar metrados en planos para confirmar si el exceso de +${formatQuantity(absDiff)} ${refUnitInfo.displayLabel} en "${spec.name}" responde a error de planilla o alcance adicional.`
        : `Emitir RFI para sustentar el déficit de ${formatQuantity(absDiff)} ${refUnitInfo.displayLabel} en "${spec.name}" antes de compras o ejecución.`,
      limitaciones:
        'Exposición calculada exclusivamente sobre Costo Directo con el precio unitario documentado; no constituye sobrevaloración ni perjuicio legalmente acreditado.',
      necesidad_revision_profesional: true,
      evidencia_validada: true,
    });

    const v1Formula =
      absImpact !== undefined && effectiveBudgetPrice !== undefined && effectiveBudgetPrice !== null
        ? `|${formatQuantity(spec.quantity)} − ${formatQuantity(unitCheck.convertedBudgetQty)}| × ${formatPen(effectiveBudgetPrice)} = ${formatPen(absImpact)}`
        : `ΔQ = ${calc.deltaQ} ${refUnitInfo.displayLabel} (sin precio unitario disponible)`;

    findings.push({
      id: createId('fnd-z'),
      ownerUid: input.ownerUid,
      projectId: context.projectId,
      runId: auditId,
      module: 'zero',
      category: isExcess ? 'exceso' : 'deficit',
      title: isExcess
        ? `${spec.name} — exceso presupuestado de ${formatQuantity(absDiff)} ${refUnitInfo.displayLabel}`
        : `${spec.name} — déficit presupuestado de ${formatQuantity(absDiff)} ${refUnitInfo.displayLabel}`,
      severity: isExcess ? 'media' : 'alta',
      requiresHumanReview: true,
      sources: [spec.source, budget.source],
      evidenceSummary: isExcess
        ? `Especificación indica ${formatQuantity(spec.quantity)} ${refUnitInfo.displayLabel} y presupuesto considera ${formatQuantity(unitCheck.convertedBudgetQty)} ${refUnitInfo.displayLabel} (exceso de +${formatQuantity(absDiff)} ${refUnitInfo.displayLabel}).`
        : `Especificación requiere ${formatQuantity(spec.quantity)} ${refUnitInfo.displayLabel} y presupuesto solo considera ${formatQuantity(unitCheck.convertedBudgetQty)} ${refUnitInfo.displayLabel} (faltan ${formatQuantity(absDiff)} ${refUnitInfo.displayLabel}).`,
      quantities: {
        required: spec.quantity,
        budgeted: unitCheck.convertedBudgetQty,
        unitRequired: refUnitInfo.displayLabel,
        unitBudgeted: refUnitInfo.displayLabel,
        canonicalUnit: spec.unitCanonical,
        difference: v1Diff,
      },
      calculation: {
        formula: v1Formula,
        difference: v1Diff,
        unitPrice: effectiveBudgetPrice ?? undefined,
        estimatedImpact: absImpact,
        currency: 'PEN',
        isEstimated: true,
      },
      normativeSources: resolveItemNorms(baseNorms, spec),
      limitation:
        'Impacto calculado sobre Costo Directo con el precio unitario del presupuesto; no constituye perjuicio ni ahorro legalmente acreditado.',
      suggestedAction: isExcess
        ? `Verificar metrados en planos para confirmar si el exceso de ${formatQuantity(absDiff)} ${refUnitInfo.displayLabel} responde a error de planilla.`
        : `Generar Solicitud de Aclaración (RFI) para sustentar el faltante de ${formatQuantity(absDiff)} ${refUnitInfo.displayLabel}.`,
      status: 'pendiente',
      createdAt: now,
      updatedAt: now,
    });
  }

  // Flag unmatched budget items (presupuestadas sin respaldo en especificación)
  for (const bud of unmatchedBudgetItems) {
    unmatchedItems++;
    const matchedCatalog = matchNormaCatalogEntry(bud.name, bud.code);
    observations.push({
      observation_id: nextObsId('extra'),
      project_id: context.projectId,
      audit_id: auditId,
      rule_id: 'RULE-MATCH-UNBACKED-BUDGET',
      tipo_observacion: 'partida_sin_respaldo',
      estado_verificacion: 'REQUIERE_REVISION',
      severidad: 'MEDIA',
      codigo_original_partida: bud.code ?? null,
      codigo_normativo_asociado: matchedCatalog?.oeCode ?? null,
      descripcion: `${bud.name} — presupuestada sin partida equivalente en especificación cargada`,
      especialidad: bud.specialty ?? null,
      documento_referencia: null,
      documento_comparado: bud.source.fileName,
      pagina_o_fila_referencia: null,
      pagina_o_fila_comparada: locString(bud),
      unidad: bud.unitRaw,
      cantidad_referencia: null,
      cantidad_presupuestada: bud.quantityState === 'ausente' ? null : bud.quantity,
      precio_unitario_documentado: bud.unitPrice ?? null,
      diferencia: null,
      variacion_porcentual: null,
      impacto_economico: null,
      formula_aplicada: null,
      norma: metradosNorm.code,
      version_normativa: metradosNorm.approvalDocument,
      numeral: matchedCatalog?.oeCode ?? 'Correspondencia documental',
      pagina_normativa: matchedCatalog?.normaPage ?? 5,
      evidencia_textual: bud.source.excerpt,
      url_oficial: metradosNorm.officialUrl,
      recomendacion: `Solicitar aclaración del alcance y plano que sustenta "${bud.name}".`,
      limitaciones: 'La partida podría pertenecer a otro tomo de especificaciones o a obras complementarias.',
      necesidad_revision_profesional: true,
      evidencia_validada: true,
    });

    findings.push({
      id: createId('fnd-z'),
      ownerUid: input.ownerUid,
      projectId: context.projectId,
      runId: auditId,
      module: 'zero',
      category: 'sin_correspondencia_especificacion',
      title: `${bud.name} — presupuestada sin respaldo en especificación`,
      severity: 'media',
      requiresHumanReview: true,
      sources: [bud.source],
      evidenceSummary: `El presupuesto incluye ${formatQuantity(bud.quantity)} ${formatCanonicalUnit(bud.unitCanonical, bud.unitRaw)}, sin partida correspondiente en la especificación cargada.`,
      quantities: {
        required: 0,
        budgeted: bud.quantity,
        unitBudgeted: bud.unitRaw,
        canonicalUnit: bud.unitCanonical,
        difference: -bud.quantity,
      },
      normativeSources: resolveItemNorms(baseNorms, bud),
      limitation: 'La partida podría pertenecer a otro tomo de especificaciones o a gastos generales.',
      suggestedAction: `Solicitar aclaración técnica sobre el plano de referencia que sustenta "${bud.name}".`,
      status: 'pendiente',
      createdAt: now,
      updatedAt: now,
    });
  }

  // Run formal V2.0 Regulatory Rule Engine
  const ruleEval = runRegulatoryRuleEngineV2({
    auditId,
    context,
    specItems,
    budgetItems,
  });

  const allRawObservations = [...observations, ...ruleEval.observations];

  // Validate EVERY single citation and evidence record (0 invented norms allowed!)
  const { validatedObservations } = validateObservationsEvidence(allRawObservations);

  // Aggregate deterministic economic breakdown (Section 09)
  const economic = aggregateEconomicBreakdown({
    itemCalcs,
    omittedWithoutPriceCount,
    unquantifiableCount,
    policy,
  });

  // Compute honest differentiated indicators C, K, T (Section 15 — zero arbitrary scores!)
  const indicators = computeAuditIndicatorsV2({
    observations: validatedObservations,
    applicableConforming: ruleEval.applicabilitySummary.applicableConforming,
    applicableNonConforming: ruleEval.applicabilitySummary.applicableNonConforming,
    nonVerifiable: ruleEval.applicabilitySummary.nonVerifiable,
    indeterminateApplicability: ruleEval.applicabilitySummary.indeterminateApplicability,
  });

  // Evaluate Obra Shield documentary risks (Section 17)
  const shieldDocumentaryRisks = evaluateDocumentaryShieldRisks({
    observations: validatedObservations,
    economic,
    budgetScope: context.budgetScope,
    promptInjectionFlagsCount,
  });

  // Build backward-compatible NormativeComplianceReport powered by REAL C, K, T metrics (not fake weights!)
  const ruleIssues: NormativeComplianceIssue[] = validatedObservations
    .filter((o) =>
      [
        'unidad_normativa',
        'seguridad_salud_sst',
        'resistencia_concreto_fc',
        'coherencia_fisica_metrado',
        'juntas_dilatacion',
        'precio_sin_sustento',
        'vigencia_normativa_no_determinable',
      ].includes(o.tipo_observacion),
    )
    .map((o) => ({
      id: o.observation_id,
      severity:
        o.estado_verificacion === 'CONFORME_EN_REGLA_EVALUADA'
          ? 'conforme'
          : o.severidad === 'CRITICA'
            ? 'critica'
            : 'alerta',
      oeCode: o.codigo_normativo_asociado ?? o.numeral ?? 'MVCS',
      normaPage: o.pagina_normativa ?? 5,
      title: o.descripcion,
      detail: o.evidencia_textual,
      recommendation: o.recomendacion,
      relatedItemName: o.codigo_original_partida ?? undefined,
    }));

  const unitChecked = specItems.length + budgetItems.length;
  const unitFailed = validatedObservations.filter((o) => o.tipo_observacion === 'unidad_normativa').length;
  const normativeAudit: NormativeComplianceReport = {
    normaTitle: metradosNorm.officialName,
    checkedItems: unitChecked,
    unitCompliantCount: Math.max(0, unitChecked - unitFailed),
    complianceScore:
      indicators.cumplimiento_reglas_evaluadas !== null
        ? Math.round(indicators.cumplimiento_reglas_evaluadas)
        : 0,
    issues: ruleIssues,
  };

  const normativeVersionsUsed = ruleEval.normsUsedIds
    .map((id) => OFFICIAL_NORMATIVE_LIBRARY[id])
    .filter(Boolean)
    .map((n) => ({
      id: n.id,
      code: n.code,
      version: n.approvalDocument,
      status: n.validityStatus,
      url: n.officialUrl,
    }));

  const result: ZeroAuditV2Result = {
    auditId,
    idempotencyKey,
    context,
    policy,
    observations: validatedObservations,
    economic,
    indicators,
    shieldDocumentaryRisks,
    findings,
    normativeAudit,
    counts: {
      filesProcessed: input.filesProcessed ?? 2,
      filesWithErrors: input.filesWithErrors ?? 0,
      specItemsExtracted: specItems.length,
      budgetItemsExtracted: budgetItems.length,
      comparableItems,
      ambiguousItems,
      unmatchedItems,
      excessCount,
      deficitCount,
      possibleOmissionsCount,
      incompatibleUnitsCount,
      duplicateCodesCount,
      groupingsDetectedCount: groupings.length,
      promptInjectionFlagsCount,
    },
    normativeVersionsUsed,
    limitations: [
      indicators.advertencia_alcance,
      economic.nota_metodologica,
      'OBRA ZERO asiste al ingeniero civil y no sustituye planos, estudios de suelos, memoria de cálculo ni verificación en obra.',
    ],
    createdAt: now,
    durationMs:
      input.durationMs ??
      Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt)),
  };

  if (input.previousResultsByKey) {
    input.previousResultsByKey.set(idempotencyKey, result);
  }

  void v1Matches;
  return result;
}

import { runAuditOrchestratorV2 } from '@/core/engine/auditOrchestrator';
import type { ProjectAuditContext, ZeroAuditV2Result } from '@/core/engine/types';
import { findBestBudgetMatch } from './matcher';
import {
  buildNormativeRefForCatalogEntry,
  evaluateMetradosCompliance,
  matchNormaCatalogEntry,
} from './metradosNorma';
import { getZeroNormativeReferences } from './normativeSources';
import { areUnitsCompatible, formatCanonicalUnit } from './units';
import type {
  ExtractedLineItem,
  Finding,
  NormativeComplianceReport,
  NormativeReference,
  ZeroAuditRun,
} from '@/types/domain';
import { createId, formatPen, formatQuantity } from '@/utils/format';

export interface ZeroAuditInput {
  ownerUid: string;
  projectId: string;
  runId: string;
  specItems: ExtractedLineItem[];
  budgetItems: ExtractedLineItem[];
  context?: Partial<ProjectAuditContext>;
}

export interface ZeroAuditEngineOutput {
  findings: Finding[];
  summary: ZeroAuditRun['summary'];
  normativeAudit: NormativeComplianceReport;
  v2: ZeroAuditV2Result;
}

function resolveItemNorms(baseNorms: NormativeReference[], item: ExtractedLineItem): NormativeReference[] {
  const entry = matchNormaCatalogEntry(item.name, item.code);
  if (!entry) return baseNorms;
  return [buildNormativeRefForCatalogEntry(entry), ...baseNorms];
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * RUMI VERIFY — Motor determinista de auditoría de metrados y presupuestos.
 * Garantías:
 * 1. Diferencia = requerido − presupuestado.
 * 2. Impacto estimado = |diferencia| × precio_unitario (solo si las unidades son compatibles y existe PU).
 * 3. Cantidades coincidentes con unidad compatible -> estado "conforme" (sin alerta de discrepancia).
 * 4. Unidades incompatibles o partidas ambiguas -> NUNCA calcula automáticamente; marca para revisión humana.
 * 5. Todo hallazgo incluye evidencia original (archivo, página/fila, fragmento) y limitación explícita.
 */
export function runZeroVerificationEngine(
  input: ZeroAuditInput,
  durationMs = 0,
): ZeroAuditEngineOutput {
  const now = new Date().toISOString();
  const findings: Finding[] = [];
  const usedBudgetIds = new Set<string>();
  const normRefs = getZeroNormativeReferences();

  let deficits = 0;
  let surpluses = 0;
  let matches = 0;
  let incompatibleUnits = 0;
  let unmatchedOrAmbiguous = 0;
  let estimatedTotalImpact = 0;

  for (const spec of input.specItems) {
    const decision = findBestBudgetMatch(spec, input.budgetItems, usedBudgetIds);

    if (decision.status === 'unmatched') {
      unmatchedOrAmbiguous++;
      findings.push({
        id: createId('fnd-z'),
        ownerUid: input.ownerUid,
        projectId: input.projectId,
        runId: input.runId,
        module: 'zero',
        category: 'sin_correspondencia_presupuesto',
        title: `${spec.name} — sin partida equivalente en presupuesto`,
        severity: 'alta',
        requiresHumanReview: true,
        sources: [spec.source],
        evidenceSummary: `Especificación requiere ${formatQuantity(spec.quantity)} ${formatCanonicalUnit(spec.unitCanonical, spec.unitRaw)}, pero no se encontró una partida correspondiente en el presupuesto cargado.`,
        quantities: {
          required: spec.quantity,
          budgeted: 0,
          unitRequired: spec.unitRaw,
          canonicalUnit: spec.unitCanonical,
          difference: spec.quantity,
        },
        normativeSources: resolveItemNorms(normRefs, spec),
        limitation:
          'La partida podría estar agrupada bajo otra denominación o incluida en un subcontrato distinto. Confirmar en el expediente completo antes de emitir adicional.',
        suggestedAction: `Emitir Solicitud de Aclaración (RFI) para verificar si "${spec.name}" fue omitida del presupuesto o incluida en otra partida.`,
        status: 'pendiente',
        createdAt: now,
        updatedAt: now,
      });
      continue;
    }

    if (decision.status === 'ambiguous' || !decision.best) {
      unmatchedOrAmbiguous++;
      const sources = decision.best ? [spec.source, decision.best.budgetItem.source] : [spec.source];
      findings.push({
        id: createId('fnd-z'),
        ownerUid: input.ownerUid,
        projectId: input.projectId,
        runId: input.runId,
        module: 'zero',
        category: 'partida_ambigua',
        title: `${spec.name} — correspondencia ambigua (revisión requerida)`,
        severity: 'media',
        requiresHumanReview: true,
        sources,
        evidenceSummary:
          decision.reason ??
          `No existe certeza suficiente para emparejar automáticamente "${spec.name}" con una partida del presupuesto.`,
        quantities: {
          required: spec.quantity,
          budgeted: decision.best?.budgetItem.quantity,
          unitRequired: spec.unitRaw,
          unitBudgeted: decision.best?.budgetItem.unitRaw,
        },
        normativeSources: resolveItemNorms(normRefs, spec),
        limitation:
          'OBRA ZERO no realiza cálculos automáticos cuando el emparejamiento entre partidas es ambiguo para evitar falsos positivos.',
        suggestedAction:
          'Revisar manualmente ambas partidas, confirmar si corresponden al mismo alcance técnico y registrar decisión del responsable.',
        status: 'pendiente',
        createdAt: now,
        updatedAt: now,
      });
      continue;
    }

    const budget = decision.best.budgetItem;
    usedBudgetIds.add(budget.id);

    // Check strict unit compatibility BEFORE any arithmetic
    if (!areUnitsCompatible(spec.unitCanonical, budget.unitCanonical)) {
      incompatibleUnits++;
      findings.push({
        id: createId('fnd-z'),
        ownerUid: input.ownerUid,
        projectId: input.projectId,
        runId: input.runId,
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
        normativeSources: resolveItemNorms(normRefs, spec),
        limitation:
          'No es técnicamente válido restar ni estimar costo entre unidades distintas sin una ficha de rendimiento o análisis de precio unitario (APU) verificado.',
        suggestedAction: `Solicitar el Análisis de Precio Unitario (APU) o rendimiento oficial para "${spec.name}" y homogeneizar la unidad entre especificación y presupuesto.`,
        status: 'pendiente',
        createdAt: now,
        updatedAt: now,
      });
      continue;
    }

    // Deterministic arithmetic with compatible units
    const unitLabel = formatCanonicalUnit(spec.unitCanonical, spec.unitRaw);
    const diff = round2(spec.quantity - budget.quantity);

    if (Math.abs(diff) < 0.0001) {
      matches++;
      findings.push({
        id: createId('fnd-z'),
        ownerUid: input.ownerUid,
        projectId: input.projectId,
        runId: input.runId,
        module: 'zero',
        category: 'conforme',
        title: `${spec.name} — metrado conforme (${formatQuantity(spec.quantity)} ${unitLabel})`,
        severity: 'info',
        requiresHumanReview: false,
        sources: [spec.source, budget.source],
        evidenceSummary: `Cantidad coincidente en ambos documentos: ${formatQuantity(spec.quantity)} ${unitLabel} requeridos frente a ${formatQuantity(budget.quantity)} ${unitLabel} presupuestados.`,
        quantities: {
          required: spec.quantity,
          budgeted: budget.quantity,
          unitRequired: unitLabel,
          unitBudgeted: unitLabel,
          canonicalUnit: spec.unitCanonical,
          difference: 0,
        },
        calculation: {
          formula: `${formatQuantity(spec.quantity)} − ${formatQuantity(budget.quantity)} = 0 ${unitLabel}`,
          difference: 0,
          unitPrice: budget.unitPrice,
          estimatedImpact: 0,
          currency: 'PEN',
          isEstimated: true,
        },
        normativeSources: resolveItemNorms(normRefs, spec),
        limitation:
          'La coincidencia cuantitativa no sustituye la verificación de calidad técnica ni especificaciones de marca/modelo en obra.',
        suggestedAction: 'Sin alerta de diferencia cuantitativa. Mantener control de calidad estándar en ejecución.',
        status: 'revisado',
        createdAt: now,
        updatedAt: now,
      });
      continue;
    }

    const isDeficit = diff > 0;
    const absDiff = round2(Math.abs(diff));
    const unitPrice = budget.unitPrice;
    const estimatedImpact =
      unitPrice !== undefined && unitPrice >= 0 ? round2(absDiff * unitPrice) : undefined;

    if (isDeficit) {
      deficits++;
    } else {
      surpluses++;
    }

    if (estimatedImpact !== undefined) {
      estimatedTotalImpact = round2(estimatedTotalImpact + estimatedImpact);
    }

    const formula =
      estimatedImpact !== undefined && unitPrice !== undefined
        ? `|${formatQuantity(spec.quantity)} − ${formatQuantity(budget.quantity)}| × ${formatPen(unitPrice)} = ${formatPen(estimatedImpact)}`
        : `${formatQuantity(spec.quantity)} − ${formatQuantity(budget.quantity)} = ${diff > 0 ? '+' : ''}${formatQuantity(diff)} ${unitLabel} (sin precio unitario disponible)`;

    findings.push({
      id: createId('fnd-z'),
      ownerUid: input.ownerUid,
      projectId: input.projectId,
      runId: input.runId,
      module: 'zero',
      category: isDeficit ? 'deficit' : 'exceso',
      title: isDeficit
        ? `${spec.name} — déficit presupuestado de ${formatQuantity(absDiff)} ${unitLabel}`
        : `${spec.name} — exceso presupuestado de ${formatQuantity(absDiff)} ${unitLabel}`,
      severity: isDeficit ? 'alta' : 'media',
      requiresHumanReview: true,
      sources: [spec.source, budget.source],
      evidenceSummary: isDeficit
        ? `Especificación requiere ${formatQuantity(spec.quantity)} ${unitLabel} pero el presupuesto solo considera ${formatQuantity(budget.quantity)} ${unitLabel} (faltan ${formatQuantity(absDiff)} ${unitLabel}).`
        : `Especificación requiere ${formatQuantity(spec.quantity)} ${unitLabel} y el presupuesto considera ${formatQuantity(budget.quantity)} ${unitLabel} (exceso de ${formatQuantity(absDiff)} ${unitLabel}).`,
      quantities: {
        required: spec.quantity,
        budgeted: budget.quantity,
        unitRequired: unitLabel,
        unitBudgeted: unitLabel,
        canonicalUnit: spec.unitCanonical,
        difference: diff,
      },
      calculation: {
        formula,
        difference: diff,
        unitPrice,
        estimatedImpact,
        currency: 'PEN',
        isEstimated: true,
      },
      normativeSources: resolveItemNorms(normRefs, spec),
      limitation:
        'El impacto económico es una estimación basada únicamente en el precio unitario del presupuesto cargado; no constituye un ahorro demostrado ni una aprobación presupuestal.',
      suggestedAction: isDeficit
        ? `Generar Solicitud de Aclaración (RFI) para sustentar el faltante de ${formatQuantity(absDiff)} ${unitLabel} en "${spec.name}" antes de iniciar compras o ejecución.`
        : `Verificar metrados en planos para confirmar si el exceso de ${formatQuantity(absDiff)} ${unitLabel} en "${spec.name}" responde a merma o error de metrado.`,
      status: 'pendiente',
      createdAt: now,
      updatedAt: now,
    });
  }

  // Flag budget items that had no counterpart in specifications
  for (const budget of input.budgetItems) {
    if (usedBudgetIds.has(budget.id)) continue;
    unmatchedOrAmbiguous++;
    findings.push({
      id: createId('fnd-z'),
      ownerUid: input.ownerUid,
      projectId: input.projectId,
      runId: input.runId,
      module: 'zero',
      category: 'sin_correspondencia_especificacion',
      title: `${budget.name} — presupuestada sin respaldo en especificación`,
      severity: 'media',
      requiresHumanReview: true,
      sources: [budget.source],
      evidenceSummary: `El presupuesto incluye ${formatQuantity(budget.quantity)} ${formatCanonicalUnit(budget.unitCanonical, budget.unitRaw)}, pero no aparece en las especificaciones cargadas.`,
      quantities: {
        required: 0,
        budgeted: budget.quantity,
        unitBudgeted: budget.unitRaw,
        canonicalUnit: budget.unitCanonical,
        difference: -budget.quantity,
      },
      normativeSources: resolveItemNorms(normRefs, budget),
      limitation:
        'La partida podría pertenecer a otro tomo de especificaciones o a gastos generales. Confirmar antes de deducir.',
      suggestedAction: `Solicitar aclaración técnica sobre el alcance y plano de referencia que sustenta "${budget.name}".`,
      status: 'pendiente',
      createdAt: now,
      updatedAt: now,
    });
  }

  const traceableCount = findings.filter(
    (f) => f.sources.length > 0 && f.sources.every((s) => Boolean(s.fileName && s.excerpt)),
  ).length;
  const normativeAudit = evaluateMetradosCompliance(input.specItems, input.budgetItems);
  const v2 = runAuditOrchestratorV2({
    ownerUid: input.ownerUid,
    projectId: input.projectId,
    runId: input.runId,
    specItems: input.specItems,
    budgetItems: input.budgetItems,
    context: input.context,
    durationMs,
  });

  return {
    findings,
    normativeAudit,
    v2,
    summary: {
      totalCompared: findings.length,
      deficits,
      surpluses,
      matches,
      incompatibleUnits,
      unmatchedOrAmbiguous,
      estimatedTotalImpact,
      traceablePercent: findings.length > 0 ? Math.round((traceableCount / findings.length) * 100) : 100,
      durationMs,
    },
  };
}

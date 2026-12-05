import type { ActionItem, ConsolidatedReport, Finding, Project } from '@/types/domain';
import { createId, formatDateTime, formatPen, formatQuantity } from '@/utils/format';

/**
 * RUMI ACTION — Genera solicitudes formales de aclaración (RFI), listas de inspección
 * e informes consolidados trazables listos para revisión profesional.
 */
export function buildRfiActionForFinding(params: {
  ownerUid: string;
  project: Project;
  finding: Finding;
  recipient?: string;
}): ActionItem {
  const { finding, project } = params;
  const now = new Date().toISOString();
  const rfiCode = `RFI-${project.code}-${Date.now().toString().slice(-4)}`;

  const sourcesBlock = finding.sources
    .map((s) => {
      const loc = s.page ? `Página ${s.page}` : s.row ? `Fila ${s.row}` : 'Evidencia visual';
      return `- [${s.documentRole.toUpperCase()}] ${s.fileName} (${loc}): "${s.excerpt}"`;
    })
    .join('\n');

  const calcBlock = finding.calculation
    ? `\nCÁLCULO VERIFICABLE (ESTIMADO):\n- Fórmula: ${finding.calculation.formula}\n- Diferencia (req − pres): ${formatQuantity(finding.calculation.difference)}\n- Impacto económico estimado: ${formatPen(finding.calculation.estimatedImpact)}\n`
    : '';

  const body = `SOLICITUD DE ACLARACIÓN TÉCNICA (${rfiCode})
========================================================
Proyecto: ${project.name} (${project.code}) — ${project.location}
Fecha de emisión: ${formatDateTime(now)}
Módulo origen: ${finding.module === 'zero' ? 'OBRA ZERO — Auditoría Documental' : 'OBRA ZERO — Obra Shield (Orientación Preventiva)'}
Asunto: ${finding.title}

1. DESCRIPCIÓN DEL HALLAZGO
${finding.evidenceSummary}

2. EVIDENCIA ORIGINAL CITADA
${sourcesBlock}
${calcBlock}
3. LIMITACIÓN Y CRITERIO DE REVISIÓN
${finding.limitation}

4. ACCIÓN SOLICITADA
${finding.suggestedAction}

Nota: Documento borrador generado por OBRA ZERO para revisión y aprobación del profesional responsable. No constituye aprobación automática de presupuesto ni certificación estructural.`;

  return {
    id: createId('act'),
    ownerUid: params.ownerUid,
    projectId: project.id,
    findingId: finding.id,
    module: finding.module,
    type:
      finding.module === 'zero'
        ? 'solicitud_aclaracion_rfi'
        : finding.category === 'peligro_inmediato'
          ? 'alerta_seguridad'
          : 'inspeccion_profesional',
    title: `${rfiCode}: ${finding.title}`,
    recipient:
      params.recipient ??
      (finding.module === 'zero'
        ? 'Jefatura de Oficina Técnica / Supervisión de Obra'
        : 'Ingeniero Civil Especialista / Responsable del Inmueble'),
    body,
    status: 'borrador',
    createdAt: now,
  };
}

export function generateConsolidatedProjectReport(params: {
  ownerUid: string;
  project: Project;
  findings: Finding[];
}): ConsolidatedReport {
  const now = new Date().toISOString();
  const projectFindings = params.findings.filter((f) => f.projectId === params.project.id);
  const zeroFindings = projectFindings.filter((f) => f.module === 'zero');
  const shieldFindings = projectFindings.filter((f) => f.module === 'shield');
  const pendingCount = projectFindings.filter((f) => f.status === 'pendiente').length;
  const estimatedImpactPen = zeroFindings.reduce(
    (acc, f) => acc + (f.calculation?.estimatedImpact ?? 0),
    0,
  );

  const lines: string[] = [
    `# INFORME CONSOLIDADO DE INTELIGENCIA DE OBRA — OBRA ZERO`,
    ``,
    `- **Proyecto:** ${params.project.name} (${params.project.code})`,
    `- **Ubicación:** ${params.project.location}`,
    `- **Fecha de generación:** ${formatDateTime(now)}`,
    `- **Hallazgos Auditoría Zero:** ${zeroFindings.length} | **Hallazgos Obra Shield:** ${shieldFindings.length}`,
    `- **Pendientes de revisión humana:** ${pendingCount}`,
    `- **Impacto económico estimado (Zero, referencial):** ${formatPen(estimatedImpactPen)}`,
    ``,
    `> **Declaración de alcance:** Auditoría Zero no aprueba presupuestos automáticamente y el impacto económico es una estimación. Obra Shield no diagnostica ni certifica seguridad estructural. Todas las decisiones requieren validación de un profesional competente.`,
    ``,
    `## 1. Hallazgos de Auditoría Documental (Auditoría Zero)`,
  ];

  if (zeroFindings.length === 0) {
    lines.push('_Sin hallazgos registrados en Auditoría Zero para este proyecto._', '');
  } else {
    for (const f of zeroFindings) {
      lines.push(
        `### ${f.title}`,
        `- **Estado de revisión:** ${f.status.toUpperCase()} | **Categoría:** ${f.category}`,
        `- **Evidencia:** ${f.evidenceSummary}`,
        f.calculation ? `- **Fórmula:** \`${f.calculation.formula}\`` : '',
        `- **Fuentes:** ${f.sources.map((s) => `${s.fileName} (${s.page ? `p. ${s.page}` : s.row ? `fila ${s.row}` : 'ref'})`).join(' vs ')}`,
        `- **Acción recomendada:** ${f.suggestedAction}`,
        `- **Limitación:** ${f.limitation}`,
        f.reviewerNote ? `- **Nota del revisor:** ${f.reviewerNote}` : '',
        '',
      );
    }
  }

  lines.push(`## 2. Orientación Preventiva Visual (Obra Shield)`);

  if (shieldFindings.length === 0) {
    lines.push('_Sin inspecciones visuales registradas en Obra Shield para este proyecto._', '');
  } else {
    for (const f of shieldFindings) {
      lines.push(
        `### ${f.title}`,
        `- **Prioridad:** ${f.category} | **Estado de revisión:** ${f.status.toUpperCase()}`,
        `- **Orientación:** ${f.evidenceSummary}`,
        `- **Acción recomendada:** ${f.suggestedAction}`,
        `- **Referencias normativas orientativas:** ${f.normativeSources.map((n) => n.code).join('; ') || 'Ninguna'}`,
        `- **Limitación:** ${f.limitation}`,
        '',
      );
    }
  }

  return {
    id: createId('rep'),
    ownerUid: params.ownerUid,
    projectId: params.project.id,
    title: `Informe técnico — ${params.project.name} (${formatDateTime(now)})`,
    generatedAt: now,
    zeroFindingsCount: zeroFindings.length,
    shieldFindingsCount: shieldFindings.length,
    pendingCount,
    estimatedImpactPen,
    markdownContent: lines.filter((l) => l !== undefined).join('\n'),
  };
}

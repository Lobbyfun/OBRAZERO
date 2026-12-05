import type { Finding, ZeroAuditRun } from '@/types/domain';

function csvEscape(val: string | number | boolean | undefined | null): string {
  if (val === undefined || val === null) return '';
  const str = String(val);
  if (/[",\n\r;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Exporta los hallazgos de auditoría a CSV con BOM UTF-8
 * para abrirse directamente en Microsoft Excel sin romper tildes ni símbolos (S/, m²).
 */
export function exportFindingsToExcelCsv(findings: Finding[], projectCode: string): void {
  const headers = [
    'ID',
    'Módulo',
    'Categoría',
    'Hallazgo',
    'Requerido',
    'Unidad Req.',
    'Presupuestado',
    'Unidad Pres.',
    'Diferencia',
    'Precio Unitario (S/)',
    'Impacto Estimado (S/)',
    'Fórmula Verificable',
    'Fuentes Citadas',
    'Estado Revisión',
    'Acción Sugerida',
    'Limitación',
  ];

  const rows = findings.map((f) => [
    f.id,
    f.module.toUpperCase(),
    f.category,
    f.title,
    f.quantities?.required ?? '',
    f.quantities?.unitRequired ?? '',
    f.quantities?.budgeted ?? '',
    f.quantities?.unitBudgeted ?? '',
    f.quantities?.difference ?? '',
    f.calculation?.unitPrice ?? '',
    f.calculation?.estimatedImpact ?? '',
    f.calculation?.formula ?? 'No calculable (revisión requerida)',
    f.sources
      .map((s) => `${s.fileName} (${s.page ? `pág. ${s.page}` : s.row ? `fila ${s.row}` : s.documentRole})`)
      .join(' | '),
    f.status,
    f.suggestedAction,
    f.limitation,
  ]);

  const csvBody =
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map(csvEscape).join(',')).join('\r\n');

  const blob = new Blob([csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `OBRA_ZERO_Auditoria_${projectCode}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Exporta el informe técnico V2.0 completo (Secciones 13 y 16):
 * Metadatos, versiones normativas, indicadores C/K/T, desglose económico separado
 * y contrato completo de 30 campos por observación.
 */
export function exportV2AuditReportToExcelCsv(run: ZeroAuditRun, projectCode: string): void {
  const v2 = run.v2;
  if (!v2) {
    return;
  }

  const metaRows: (string | number | null)[][] = [
    ['INFORME TÉCNICO DE AUDITORÍA — OBRA ZERO ENGINE V2.0'],
    ['Fecha de auditoría', v2.createdAt, 'Audit ID', v2.auditId, 'Huella idempotente', v2.idempotencyKey],
    ['Proyecto', projectCode, 'Naturaleza', v2.context.nature, 'Alcance presupuesto', v2.context.budgetScope],
    ['Documento referencia', run.specDocument.fileName, 'Documento comparado', run.budgetDocument.fileName],
    [
      'Cumplimiento reglas evaluadas (C)',
      v2.indicators.cumplimiento_reglas_evaluadas !== null ? `${v2.indicators.cumplimiento_reglas_evaluadas}%` : 'No calculable',
      'Cobertura normativa (K)',
      v2.indicators.cobertura_normativa !== null ? `${v2.indicators.cobertura_normativa}%` : 'No calculable',
      'Trazabilidad validada (T)',
      v2.indicators.trazabilidad_documental !== null ? `${v2.indicators.trazabilidad_documental}%` : 'No calculable',
    ],
    [
      'Excesos cuantificados (CD S/)',
      v2.economic.excesos_cuantificados.toFixed(2),
      'Déficits cuantificados (CD S/)',
      v2.economic.deficits_cuantificados.toFixed(2),
      'Impacto neto (CD S/)',
      v2.economic.impacto_neto.toFixed(2),
      'Exposición absoluta (CD S/)',
      v2.economic.exposicion_economica_absoluta.toFixed(2),
    ],
    [
      'Normas versionadas aplicadas',
      v2.normativeVersionsUsed.map((n) => `${n.code} (${n.version} · ${n.status})`).join(' | '),
    ],
    ['Advertencia y limitaciones', v2.limitations.join(' | ')],
    [],
  ];

  const headers = [
    'observation_id',
    'project_id',
    'audit_id',
    'rule_id',
    'tipo_observacion',
    'estado_verificacion',
    'severidad',
    'codigo_original_partida',
    'codigo_normativo_asociado',
    'descripcion',
    'especialidad',
    'documento_referencia',
    'documento_comparado',
    'pagina_o_fila_referencia',
    'pagina_o_fila_comparada',
    'unidad',
    'cantidad_referencia',
    'cantidad_presupuestada',
    'precio_unitario_documentado',
    'diferencia_dQ',
    'variacion_porcentual',
    'impacto_economico_PEN',
    'formula_aplicada',
    'norma',
    'version_normativa',
    'numeral',
    'pagina_normativa',
    'evidencia_textual',
    'url_oficial',
    'recomendacion',
    'limitaciones',
    'necesidad_revision_profesional',
    'evidencia_validada',
  ];

  const obsRows = v2.observations.map((o) => [
    o.observation_id,
    o.project_id,
    o.audit_id,
    o.rule_id,
    o.tipo_observacion,
    o.estado_verificacion,
    o.severidad,
    o.codigo_original_partida,
    o.codigo_normativo_asociado,
    o.descripcion,
    o.especialidad,
    o.documento_referencia,
    o.documento_comparado,
    o.pagina_o_fila_referencia,
    o.pagina_o_fila_comparada,
    o.unidad,
    o.cantidad_referencia,
    o.cantidad_presupuestada,
    o.precio_unitario_documentado,
    o.diferencia,
    o.variacion_porcentual,
    o.impacto_economico,
    o.formula_aplicada,
    o.norma,
    o.version_normativa,
    o.numeral,
    o.pagina_normativa,
    o.evidencia_textual,
    o.url_oficial,
    o.recomendacion,
    o.limitaciones,
    o.necesidad_revision_profesional ? 'SI' : 'NO',
    o.evidencia_validada ? 'SI' : 'NO',
  ]);

  const csvBody =
    '\uFEFF' +
    [...metaRows, headers, ...obsRows].map((row) => row.map(csvEscape).join(',')).join('\r\n');

  const blob = new Blob([csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `OBRA_ZERO_V2_Contrato_${projectCode}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

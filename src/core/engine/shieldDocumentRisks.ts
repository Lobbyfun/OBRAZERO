import type { AuditObservationV2, EconomicBreakdownV2, ShieldDocumentaryRisk } from './types';

const SHIELD_DOC_LIMITATION =
  'Indicio preventivo documental detectado por Obra Shield. No diagnostica seguridad estructural ni acredita perjuicio económico; requiere verificación por ingeniero civil colegiado con planos y visita técnica.';

/**
 * Obra Shield — Módulo preventivo de riesgos documentales (Sección 17).
 * Identifica indicios documentales de:
 * - Seguridad y salud (OE.1.2 / G.050)
 * - Ausencia de información técnica necesaria
 * - Contradicciones entre documentos (ej. f'c=210 vs f'c=175)
 * - Unidades incompatibles
 * - Cantidades inconsistentes
 * - Presupuestos incompletos
 * - Precios unitarios sin sustento / parciales inconsistentes
 * - Inyección o integridad de archivos
 */
export function evaluateDocumentaryShieldRisks(params: {
  observations: AuditObservationV2[];
  economic: EconomicBreakdownV2;
  budgetScope: 'completo' | 'parcial' | 'desconocido';
  promptInjectionFlagsCount: number;
}): ShieldDocumentaryRisk[] {
  const risks: ShieldDocumentaryRisk[] = [];
  const { observations, economic, budgetScope, promptInjectionFlagsCount } = params;

  // 1. Seguridad y salud
  const sstIssues = observations.filter(
    (o) =>
      o.tipo_observacion === 'seguridad_salud_sst' &&
      o.estado_verificacion !== 'CONFORME_EN_REGLA_EVALUADA',
  );
  if (sstIssues.length > 0) {
    const isCritical = sstIssues.some((s) => s.severidad === 'CRITICA');
    risks.push({
      id: 'shield-doc-sst',
      category: 'seguridad_y_salud',
      severity: isCritical ? 'CRITICA' : 'MEDIA',
      title: isCritical
        ? 'Riesgo de seguridad en obra: ausencia de presupuesto SST (OE.1.2 / G.050)'
        : 'Cobertura de Seguridad y Salud (OE.1.2) no verificable en presupuesto parcial',
      detail: sstIssues.map((s) => s.descripcion).join(' · '),
      evidenceRefs: sstIssues.map((s) => s.observation_id),
      normativeCode: 'OE.1.2 / RNE G.050',
      limitation: SHIELD_DOC_LIMITATION,
      requiresProfessionalReview: true,
    });
  }

  // 2. Contradicciones técnicas entre documentos (ej. degradación f'c)
  const techContradictions = observations.filter(
    (o) =>
      o.tipo_observacion === 'resistencia_concreto_fc' ||
      o.tipo_observacion === 'emparejamiento_ambiguo',
  );
  if (techContradictions.length > 0) {
    const hasFc = techContradictions.some((o) => o.tipo_observacion === 'resistencia_concreto_fc');
    risks.push({
      id: 'shield-doc-contradiction',
      category: 'contradiccion_documental',
      severity: hasFc ? 'CRITICA' : 'MEDIA',
      title: hasFc
        ? `Contradicción estructural crítica: ${techContradictions.filter((o) => o.tipo_observacion === 'resistencia_concreto_fc').length} partida(s) con resistencia f'c reducida`
        : `${techContradictions.length} partida(s) con correspondencia documental contradictoria o ambigua`,
      detail: techContradictions
        .slice(0, 3)
        .map((c) => c.descripcion)
        .join(' | '),
      evidenceRefs: techContradictions.map((c) => c.observation_id),
      normativeCode: hasFc ? 'RNE E.060' : 'MVCS RD 073-2010',
      limitation: SHIELD_DOC_LIMITATION,
      requiresProfessionalReview: true,
    });
  }

  // 3. Unidades incompatibles
  const unitIssues = observations.filter(
    (o) => o.tipo_observacion === 'unidad_incompatible' || o.tipo_observacion === 'unidad_normativa',
  );
  if (unitIssues.length > 0) {
    risks.push({
      id: 'shield-doc-units',
      category: 'unidades_incompatibles',
      severity: 'ALTA',
      title: `${unitIssues.length} partida(s) con incompatibilidad dimensional o unidad fuera de norma`,
      detail:
        'Impide cuantificar el alcance real sin APU verificado y eleva el riesgo de adicionales o disputas contractuales.',
      evidenceRefs: unitIssues.map((u) => u.observation_id),
      normativeCode: 'MVCS RD 073-2010',
      limitation: SHIELD_DOC_LIMITATION,
      requiresProfessionalReview: true,
    });
  }

  // 4. Cantidades inconsistentes / variaciones significativas / coherencia física
  const qtyIssues = observations.filter(
    (o) =>
      o.tipo_observacion === 'cantidad_exceso' ||
      o.tipo_observacion === 'cantidad_deficit' ||
      o.tipo_observacion === 'coherencia_fisica_metrado',
  ).filter((o) => o.estado_verificacion !== 'CONFORME_EN_REGLA_EVALUADA');

  if (qtyIssues.length > 0) {
    risks.push({
      id: 'shield-doc-quantities',
      category: 'cantidades_inconsistentes',
      severity: qtyIssues.some((q) => q.severidad === 'ALTA' || q.severidad === 'CRITICA') ? 'ALTA' : 'MEDIA',
      title: `${qtyIssues.length} inconsistencia(s) cuantitativa(s) o física(s) detectada(s)`,
      detail: `Exposición documental absoluta de S/ ${economic.exposicion_economica_absoluta.toFixed(2)} en costo directo (Excesos: S/ ${economic.excesos_cuantificados.toFixed(2)} · Déficits: S/ ${economic.deficits_cuantificados.toFixed(2)}).`,
      evidenceRefs: qtyIssues.map((q) => q.observation_id),
      normativeCode: 'MVCS RD 073-2010',
      limitation: SHIELD_DOC_LIMITATION,
      requiresProfessionalReview: true,
    });
  }

  // 5. Presupuesto incompleto / omisiones
  const omissions = observations.filter((o) => o.tipo_observacion === 'omision_partida');
  if (omissions.length > 0 || budgetScope === 'parcial') {
    risks.push({
      id: 'shield-doc-incomplete',
      category: 'presupuesto_incompleto',
      severity: omissions.length > 0 ? 'ALTA' : 'MEDIA',
      title:
        budgetScope === 'parcial'
          ? 'Presupuesto de alcance parcial — cobertura incompleta de partidas'
          : `${omissions.length} partida(s) especificada(s) sin correspondencia en el presupuesto`,
      detail:
        budgetScope === 'parcial'
          ? 'No es posible descartar omisiones de partidas generales ni SST mientras no se audite el presupuesto integral.'
          : 'Revisar si estas partidas están agrupadas en otro capítulo o requieren incorporación mediante RFI.',
      evidenceRefs: omissions.map((o) => o.observation_id),
      normativeCode: 'MVCS RD 073-2010',
      limitation: SHIELD_DOC_LIMITATION,
      requiresProfessionalReview: true,
    });
  }

  // 6. Precios unitarios sin sustento o parciales inconsistentes
  const priceOrPartial = observations.filter(
    (o) =>
      o.tipo_observacion === 'precio_sin_sustento' ||
      o.tipo_observacion === 'parcial_inconsistente',
  );
  if (priceOrPartial.length > 0 || economic.impactos_no_cuantificables > 0) {
    risks.push({
      id: 'shield-doc-prices',
      category: 'precios_sin_sustento',
      severity: economic.parciales_inconsistentes > 0 ? 'ALTA' : 'MEDIA',
      title: 'Precios unitarios ausentes o inconsistencias aritméticas en parciales',
      detail: `Impactos no cuantificables: ${economic.impactos_no_cuantificables} · Parciales inconsistentes (Qp × Pp ≠ parcial): ${economic.parciales_inconsistentes}.`,
      evidenceRefs: priceOrPartial.map((p) => p.observation_id),
      normativeCode: null,
      limitation: SHIELD_DOC_LIMITATION,
      requiresProfessionalReview: true,
    });
  }

  // 7. Ausencia de información técnica (datos ausentes / ilegibles / vigencia indeterminable)
  const missingTech = observations.filter(
    (o) =>
      o.tipo_observacion === 'dato_ausente_o_ambiguo' ||
      o.tipo_observacion === 'vigencia_normativa_no_determinable',
  );
  if (missingTech.length > 0) {
    risks.push({
      id: 'shield-doc-missing-info',
      category: 'informacion_tecnica_ausente',
      severity: 'MEDIA',
      title: `${missingTech.length} dato(s) técnico(s) ausente(s), ilegible(s) o de vigencia no determinable`,
      detail: missingTech
        .slice(0, 3)
        .map((m) => m.descripcion)
        .join(' | '),
      evidenceRefs: missingTech.map((m) => m.observation_id),
      normativeCode: 'RNE G.030',
      limitation: SHIELD_DOC_LIMITATION,
      requiresProfessionalReview: true,
    });
  }

  // 8. Integridad / intento de inyección de instrucciones
  if (promptInjectionFlagsCount > 0) {
    risks.push({
      id: 'shield-doc-integrity',
      category: 'inyeccion_o_integridad',
      severity: 'ALTA',
      title: `Alerta de integridad documental: ${promptInjectionFlagsCount} texto(s) con instrucciones embebidas neutralizadas`,
      detail:
        'Se detectaron frases orientadas a manipular la auditoría dentro de los documentos cargados; fueron tratadas únicamente como datos y neutralizadas.',
      evidenceRefs: observations
        .filter((o) => o.tipo_observacion === 'inyeccion_prompt_detectada')
        .map((o) => o.observation_id),
      normativeCode: null,
      limitation: SHIELD_DOC_LIMITATION,
      requiresProfessionalReview: true,
    });
  }

  return risks;
}

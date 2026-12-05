import { matchNormaCatalogEntry } from '@/core/rules/metradosNorma';
import {
  evaluateNormApplicability,
  OFFICIAL_NORMATIVE_LIBRARY,
} from './regulatoryLibrary';
import type {
  AuditObservationV2,
  NormalizedLineItem,
  ProjectAuditContext,
} from './types';
import { evaluateUnitCompatibilityAndConvert } from './unitValidation';
import { extractTechnicalAttributes } from './itemMatching';

export interface RuleEngineEvaluationResult {
  observations: AuditObservationV2[];
  applicabilitySummary: {
    applicableEvaluatedConclusive: number;
    applicableConforming: number;
    applicableNonConforming: number;
    nonVerifiable: number;
    indeterminateApplicability: number;
    notApplicable: number;
  };
  normsUsedIds: string[];
}

function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatLocation(item: NormalizedLineItem | null | undefined): string | null {
  if (!item) return null;
  if (item.sheetName && item.cellRef) return `${item.sheetName}!${item.cellRef}`;
  if (item.source.page) return `pág. ${item.source.page}`;
  if (item.source.row) return `fila ${item.source.row}`;
  return null;
}

/**
 * Motor formal de reglas normativas V2.0 (Secciones 11, 13 y 14).
 * Cada observación nace con respaldo normativo oficial, control de vigencia,
 * verificación de aplicabilidad y tratamiento explícito de presupuestos parciales.
 */
export function runRegulatoryRuleEngineV2(params: {
  auditId: string;
  context: ProjectAuditContext;
  specItems: NormalizedLineItem[];
  budgetItems: NormalizedLineItem[];
}): RuleEngineEvaluationResult {
  const { auditId, context, specItems, budgetItems } = params;
  const observations: AuditObservationV2[] = [];
  const normsUsed = new Set<string>();
  let obsSeq = 1;

  let applicableConforming = 0;
  let applicableNonConforming = 0;
  let nonVerifiable = 0;
  let indeterminateApplicability = 0;
  let notApplicable = 0;

  const metradosNorm = OFFICIAL_NORMATIVE_LIBRARY['MVCS-RD-073-2010'];
  const e060Norm = OFFICIAL_NORMATIVE_LIBRARY['RNE-E060'];
  const g050Norm = OFFICIAL_NORMATIVE_LIBRARY['RNE-G050'];
  const e030Norm = OFFICIAL_NORMATIVE_LIBRARY['RNE-E030'];

  const nextId = (prefix: string) => `${auditId}-${prefix}-${obsSeq++}`;

  // =========================================================================
  // REGLA 1: Aplicabilidad de Ley 32069 (Contrataciones Públicas — Sección 05)
  // Nunca aplicar automáticamente a proyectos privados.
  // =========================================================================
  const ley32069Check = evaluateNormApplicability('LEY-32069', context);
  if (ley32069Check) {
    normsUsed.add('LEY-32069');
    if (ley32069Check.applicable === 'no') {
      notApplicable++;
      observations.push({
        observation_id: nextId('norm-proc'),
        project_id: context.projectId,
        audit_id: auditId,
        rule_id: 'RULE-LEY-32069-SCOPE',
        tipo_observacion: 'codificacion_normativa',
        estado_verificacion: 'NO_APLICA',
        severidad: 'INFORMATIVA',
        codigo_original_partida: null,
        codigo_normativo_asociado: 'LEY-32069',
        descripcion: 'Régimen de contrataciones públicas (Ley N.º 32069) no aplicable a proyecto privado',
        especialidad: 'Marco contractual',
        documento_referencia: null,
        documento_comparado: null,
        pagina_o_fila_referencia: null,
        pagina_o_fila_comparada: null,
        unidad: null,
        cantidad_referencia: null,
        cantidad_presupuestada: null,
        precio_unitario_documentado: null,
        diferencia: null,
        variacion_porcentual: null,
        impacto_economico: null,
        formula_aplicada: null,
        norma: ley32069Check.norm.code,
        version_normativa: ley32069Check.norm.approvalDocument,
        numeral: 'Ámbito de aplicación',
        pagina_normativa: null,
        evidencia_textual: ley32069Check.reason,
        url_oficial: ley32069Check.norm.officialUrl,
        recomendacion: 'Aplicar únicamente normativa técnica edificatoria (RNE / MVCS) y bases contractuales privadas.',
        limitaciones: 'Basado en la naturaleza de proyecto declarada en el contexto de auditoría.',
        necesidad_revision_profesional: false,
        evidencia_validada: true,
      });
    } else if (ley32069Check.applicable === 'indeterminado') {
      indeterminateApplicability++;
      observations.push({
        observation_id: nextId('norm-proc'),
        project_id: context.projectId,
        audit_id: auditId,
        rule_id: 'RULE-LEY-32069-SCOPE',
        tipo_observacion: 'vigencia_normativa_no_determinable',
        estado_verificacion: 'NO_VERIFICABLE',
        severidad: 'INFORMATIVA',
        codigo_original_partida: null,
        codigo_normativo_asociado: 'LEY-32069',
        descripcion: 'Aplicabilidad de Ley N.º 32069 indeterminada (naturaleza pública/privada no declarada)',
        especialidad: 'Marco contractual',
        documento_referencia: null,
        documento_comparado: null,
        pagina_o_fila_referencia: null,
        pagina_o_fila_comparada: null,
        unidad: null,
        cantidad_referencia: null,
        cantidad_presupuestada: null,
        precio_unitario_documentado: null,
        diferencia: null,
        variacion_porcentual: null,
        impacto_economico: null,
        formula_aplicada: null,
        norma: ley32069Check.norm.code,
        version_normativa: ley32069Check.norm.approvalDocument,
        numeral: 'Régimen transitorio',
        pagina_normativa: null,
        evidencia_textual: ley32069Check.reason,
        url_oficial: ley32069Check.norm.officialUrl,
        recomendacion: 'Declarar si la obra es pública o privada y su fecha de convocatoria para aplicar el régimen contractual correcto.',
        limitaciones: 'No se asume régimen de contratación pública sin confirmación del proyecto.',
        necesidad_revision_profesional: true,
        evidencia_validada: true,
      });
    }
  }

  // =========================================================================
  // REGLA 2: Unidades reglamentarias según Norma Técnica de Metrados (RD 073-2010)
  // =========================================================================
  const allItems = [...specItems, ...budgetItems];
  const seenUnitKeys = new Set<string>();
  let checkedCatalogUnits = 0;
  let compliantCatalogUnits = 0;

  for (const item of allItems) {
    const entry = matchNormaCatalogEntry(item.name, item.code);
    if (!entry) continue;
    normsUsed.add('MVCS-RD-073-2010');
    checkedCatalogUnits++;

    // Allow exact unit match OR same-dimension unit (e.g., cm vs m in length — flagged cleanly if unit differs from official label)
    const exactAllowed = entry.allowedUnits.includes(item.unitCanonical);
    const sameDimAllowed =
      exactAllowed ||
      entry.allowedUnits.some(
        (allowed) => evaluateUnitCompatibilityAndConvert(allowed, item.unitRaw, null).compatible,
      );

    if (exactAllowed) {
      compliantCatalogUnits++;
      applicableConforming++;
    } else if (sameDimAllowed) {
      // Dimensionally exact compatible unit (e.g., cm vs m, t vs kg): compliant dimensionally with informative standardization note
      compliantCatalogUnits++;
      applicableConforming++;
      const key = `dim-${entry.oeCode}-${item.unitRaw}-${item.source.documentRole}`;
      if (!seenUnitKeys.has(key)) {
        seenUnitKeys.add(key);
        observations.push({
          observation_id: nextId('norm-unitdim'),
          project_id: context.projectId,
          audit_id: auditId,
          rule_id: `RULE-METRADOS-UNIT-${entry.oeCode}`,
          tipo_observacion: 'unidad_normativa',
          estado_verificacion: 'CONFORME_EN_REGLA_EVALUADA',
          severidad: 'INFORMATIVA',
          codigo_original_partida: item.code ?? null,
          codigo_normativo_asociado: entry.oeCode,
          descripcion: `Unidad dimensionalmente compatible con sugerencia de estandarización en "${item.name}" (${item.unitRaw} → ${entry.officialUnitLabel})`,
          especialidad: entry.specialty,
          documento_referencia: item.source.documentRole === 'especificacion' ? item.source.fileName : null,
          documento_comparado: item.source.documentRole === 'presupuesto' ? item.source.fileName : null,
          pagina_o_fila_referencia: item.source.documentRole === 'especificacion' ? formatLocation(item) : null,
          pagina_o_fila_comparada: item.source.documentRole === 'presupuesto' ? formatLocation(item) : null,
          unidad: item.unitRaw,
          cantidad_referencia: item.source.documentRole === 'especificacion' ? item.quantity : null,
          cantidad_presupuestada: item.source.documentRole === 'presupuesto' ? item.quantity : null,
          precio_unitario_documentado: item.unitPrice ?? null,
          diferencia: null,
          variacion_porcentual: null,
          impacto_economico: null,
          formula_aplicada: null,
          norma: metradosNorm.code,
          version_normativa: metradosNorm.approvalDocument,
          numeral: entry.oeCode,
          pagina_normativa: entry.normaPage,
          evidencia_textual: item.source.excerpt,
          url_oficial: metradosNorm.officialUrl,
          recomendacion: `Como buena práctica, expresar la partida en la unidad oficial ${entry.officialUnitLabel} (${entry.oeCode}, pág. física ${entry.normaPage}).`,
          limitaciones: 'Unidad dimensionalmente convertible sin impacto en el cálculo determinista.',
          necesidad_revision_profesional: false,
          evidencia_validada: true,
        });
      }
    } else {
      applicableNonConforming++;
      const key = `bad-${entry.oeCode}-${item.unitRaw}-${item.source.documentRole}`;
      if (!seenUnitKeys.has(key)) {
        seenUnitKeys.add(key);
        observations.push({
          observation_id: nextId('norm-unit'),
          project_id: context.projectId,
          audit_id: auditId,
          rule_id: `RULE-METRADOS-UNIT-${entry.oeCode}`,
          tipo_observacion: 'unidad_normativa',
          estado_verificacion: 'NO_CONFORME_DOCUMENTAL_VERIFICADO',
          severidad: 'ALTA',
          codigo_original_partida: item.code ?? null,
          codigo_normativo_asociado: entry.oeCode,
          descripcion: `Unidad fuera de norma en "${item.name}": figura "${item.unitRaw}", norma ${entry.oeCode} establece ${entry.officialUnitLabel}`,
          especialidad: entry.specialty,
          documento_referencia: item.source.documentRole === 'especificacion' ? item.source.fileName : null,
          documento_comparado: item.source.documentRole === 'presupuesto' ? item.source.fileName : null,
          pagina_o_fila_referencia: item.source.documentRole === 'especificacion' ? formatLocation(item) : null,
          pagina_o_fila_comparada: item.source.documentRole === 'presupuesto' ? formatLocation(item) : null,
          unidad: item.unitRaw,
          cantidad_referencia: item.source.documentRole === 'especificacion' ? item.quantity : null,
          cantidad_presupuestada: item.source.documentRole === 'presupuesto' ? item.quantity : null,
          precio_unitario_documentado: item.unitPrice ?? null,
          diferencia: null,
          variacion_porcentual: null,
          impacto_economico: null,
          formula_aplicada: null,
          norma: metradosNorm.code,
          version_normativa: metradosNorm.approvalDocument,
          numeral: entry.oeCode,
          pagina_normativa: entry.normaPage,
          evidencia_textual: item.source.excerpt,
          url_oficial: metradosNorm.officialUrl,
          recomendacion: `Homogeneizar a ${entry.officialUnitLabel} conforme a ${entry.oeCode} (pág. física ${entry.normaPage}) y sustentar rendimientos comerciales en el APU.`,
          limitaciones: 'Sujeto a revisión de bases contractuales y Análisis de Precios Unitarios (APU).',
          necesidad_revision_profesional: true,
          evidencia_validada: true,
        });
      }
    }

    // =========================================================================
    // REGLA 3: Caso inicial JUNTAS (OE.2.6.1, pág. física 48 — Sección 11)
    // Código interno diferente no constituye infracción normativa automática (Sección 08).
    // =========================================================================
    if (entry.oeCode === 'OE.2.6.1' && item.code && !item.code.trim().toUpperCase().startsWith('OE.2.6')) {
      const codeKey = `juntas-${item.code}-${item.source.documentRole}`;
      if (!seenUnitKeys.has(codeKey)) {
        seenUnitKeys.add(codeKey);
        const codingRequired = context.requireOfficialOeCoding === true || context.nature === 'publico';
        if (codingRequired) {
          applicableNonConforming++;
        } else {
          applicableConforming++;
        }
        observations.push({
          observation_id: nextId('norm-juntas'),
          project_id: context.projectId,
          audit_id: auditId,
          rule_id: 'RULE-OE-2.6.1-JUNTAS',
          tipo_observacion: 'juntas_dilatacion',
          estado_verificacion: codingRequired ? 'REQUIERE_REVISION' : 'CONFORME_EN_REGLA_EVALUADA',
          severidad: codingRequired ? 'MEDIA' : 'BAJA',
          codigo_original_partida: item.code,
          codigo_normativo_asociado: 'OE.2.6.1',
          descripcion: `Partida de juntas ("${item.name}") usa código interno ${item.code}; en catálogo oficial MVCS corresponde OE.2.6.1 (pág. 48)`,
          especialidad: 'OE.2 Estructuras',
          documento_referencia: item.source.documentRole === 'especificacion' ? item.source.fileName : null,
          documento_comparado: item.source.documentRole === 'presupuesto' ? item.source.fileName : null,
          pagina_o_fila_referencia: item.source.documentRole === 'especificacion' ? formatLocation(item) : null,
          pagina_o_fila_comparada: item.source.documentRole === 'presupuesto' ? formatLocation(item) : null,
          unidad: item.unitRaw,
          cantidad_referencia: item.source.documentRole === 'especificacion' ? item.quantity : null,
          cantidad_presupuestada: item.source.documentRole === 'presupuesto' ? item.quantity : null,
          precio_unitario_documentado: item.unitPrice ?? null,
          diferencia: null,
          variacion_porcentual: null,
          impacto_economico: null,
          formula_aplicada: null,
          norma: metradosNorm.code,
          version_normativa: metradosNorm.approvalDocument,
          numeral: 'OE.2.6.1',
          pagina_normativa: 48,
          evidencia_textual: item.source.excerpt,
          url_oficial: metradosNorm.officialUrl,
          recomendacion:
            'Alinear a OE.2.6.1 si las bases exigen codificación oficial MVCS (OE.2.4 corresponde a Estructuras Metálicas). Validar espesor y detallado únicamente contra planos estructurales.',
          limitaciones:
            'Un código interno diferente del catálogo oficial no constituye automáticamente infracción normativa en obras privadas. OBRA ZERO no evalúa suficiencia sísmica de la junta sin planos y memoria de cálculo.',
          necesidad_revision_profesional: codingRequired,
          evidencia_validada: true,
        });
      }
    }
  }

  // =========================================================================
  // REGLA 4: Seguridad y Salud en el Trabajo (OE.1.2, pág. 23 / RNE G.050)
  // Regla estricta Sección 11: Si el presupuesto es parcial, NO declarar omisión confirmada!
  // =========================================================================
  const hasBuildingWorks = allItems.some((it) => {
    const n = normalizeText(it.name);
    return (
      n.includes('concreto') ||
      n.includes('excavacion') ||
      n.includes('cimiento') ||
      n.includes('caseta') ||
      n.includes('trazo') ||
      n.includes('muro')
    );
  });

  if (hasBuildingWorks) {
    normsUsed.add('MVCS-RD-073-2010');
    normsUsed.add('RNE-G050');

    const safetyMatches = budgetItems.filter((it) => {
      const n = normalizeText(`${it.code ?? ''} ${it.name} ${it.description ?? ''}`);
      return (
        n.includes('seguridad') ||
        n.includes('psst') ||
        n.includes('sst') ||
        n.includes('g.050') ||
        n.includes('g050') ||
        /\bep[ip]s?\b/.test(n) ||
        n.includes('proteccion individual') ||
        n.includes('proteccion colectiva') ||
        n.includes('senalizacion') ||
        n.includes('prevencion de riesgos') ||
        n.includes('emergencia') ||
        n.includes('oe.1.2') ||
        /^1\.2\b/.test((it.code ?? '').trim())
      );
    });

    if (safetyMatches.length > 0 || context.hasComplementarySafetyDoc) {
      applicableConforming++;
      const refItem = safetyMatches[0];
      observations.push({
        observation_id: nextId('norm-sst-ok'),
        project_id: context.projectId,
        audit_id: auditId,
        rule_id: 'RULE-OE-1.2-SST',
        tipo_observacion: 'seguridad_salud_sst',
        estado_verificacion: 'CONFORME_EN_REGLA_EVALUADA',
        severidad: 'INFORMATIVA',
        codigo_original_partida: refItem?.code ?? null,
        codigo_normativo_asociado: 'OE.1.2',
        descripcion: refItem
          ? `Partida de Seguridad y Salud identificada en presupuesto ("${refItem.name}")`
          : 'Seguridad y Salud declarada en documento complementario del expediente',
        especialidad: 'OE.1 Obras Provisionales y SST',
        documento_referencia: null,
        documento_comparado: refItem?.source.fileName ?? context.complementaryDocumentNames?.[0] ?? null,
        pagina_o_fila_referencia: null,
        pagina_o_fila_comparada: formatLocation(refItem),
        unidad: refItem?.unitRaw ?? null,
        cantidad_referencia: null,
        cantidad_presupuestada: refItem?.quantity ?? null,
        precio_unitario_documentado: refItem?.unitPrice ?? null,
        diferencia: null,
        variacion_porcentual: null,
        impacto_economico: null,
        formula_aplicada: null,
        norma: `${metradosNorm.code} / ${g050Norm.code}`,
        version_normativa: `${metradosNorm.approvalDocument} / ${g050Norm.approvalDocument}`,
        numeral: 'OE.1.2',
        pagina_normativa: 23,
        evidencia_textual:
          refItem?.source.excerpt ??
          `Documento complementario SST registrado: ${context.complementaryDocumentNames?.join(', ') ?? 'Sí'}.`,
        url_oficial: metradosNorm.officialUrl,
        recomendacion:
          'Verificar que el desagregado incluya Plan PSST, EPI/EPP, EPC, señalización, capacitación y recursos para emergencias según alcance de obra.',
        limitaciones: 'La existencia presupuestal no acredita suficiencia del Plan de Seguridad ni cumplimiento en campo.',
        necesidad_revision_profesional: false,
        evidencia_validada: true,
      });
    } else if (context.budgetScope === 'parcial' || (context.budgetScope === 'desconocido' && budgetItems.length < 6)) {
      // Partial budget: NEVER claim confirmed omission!
      nonVerifiable++;
      observations.push({
        observation_id: nextId('norm-sst-partial'),
        project_id: context.projectId,
        audit_id: auditId,
        rule_id: 'RULE-OE-1.2-SST',
        tipo_observacion: 'seguridad_salud_sst',
        estado_verificacion: 'NO_VERIFICABLE',
        severidad: 'MEDIA',
        codigo_original_partida: null,
        codigo_normativo_asociado: 'OE.1.2',
        descripcion:
          'Seguridad y Salud (OE.1.2) no aparece en el documento cargado, pero el presupuesto es parcial o incompleto',
        especialidad: 'OE.1 Obras Provisionales y SST',
        documento_referencia: specItems[0]?.source.fileName ?? null,
        documento_comparado: budgetItems[0]?.source.fileName ?? null,
        pagina_o_fila_referencia: null,
        pagina_o_fila_comparada: null,
        unidad: null,
        cantidad_referencia: null,
        cantidad_presupuestada: null,
        precio_unitario_documentado: null,
        diferencia: null,
        variacion_porcentual: null,
        impacto_economico: null,
        formula_aplicada: null,
        norma: `${metradosNorm.code} / ${g050Norm.code}`,
        version_normativa: `${metradosNorm.approvalDocument} / ${g050Norm.approvalDocument}`,
        numeral: 'OE.1.2',
        pagina_normativa: 23,
        evidencia_textual: `Presupuesto con alcance "${context.budgetScope}" (${budgetItems.length} partidas analizadas). No se hallaron términos SST/PSST/EPI/EPP/G.050 en este extracto.`,
        url_oficial: metradosNorm.officialUrl,
        recomendacion:
          'Cargar el presupuesto integral de obra o el anexo de Seguridad y Salud antes de concluir una omisión de OE.1.2.',
        limitaciones: 'No verificable con la documentación disponible: un presupuesto parcial puede excluir el capítulo OE.1.2 por estar en otro tomo o especialidad.',
        necesidad_revision_profesional: true,
        evidencia_validada: true,
      });
    } else {
      applicableNonConforming++;
      const specHasSst = specItems.some((s) =>
        /seguridad|psst|sst|g\.?050|oe\.1\.2/i.test(`${s.code ?? ''} ${s.name}`),
      );
      observations.push({
        observation_id: nextId('norm-sst-miss'),
        project_id: context.projectId,
        audit_id: auditId,
        rule_id: 'RULE-OE-1.2-SST',
        tipo_observacion: 'seguridad_salud_sst',
        estado_verificacion: specHasSst ? 'NO_CONFORME_DOCUMENTAL_VERIFICADO' : 'POSIBLE_OMISION',
        severidad: 'CRITICA',
        codigo_original_partida: null,
        codigo_normativo_asociado: 'OE.1.2',
        descripcion:
          'Ausencia de partidas de Seguridad y Salud en el Trabajo (OE.1.2 / RNE G.050) en presupuesto completo',
        especialidad: 'OE.1 Obras Provisionales y SST',
        documento_referencia: specItems[0]?.source.fileName ?? null,
        documento_comparado: budgetItems[0]?.source.fileName ?? null,
        pagina_o_fila_referencia: null,
        pagina_o_fila_comparada: null,
        unidad: null,
        cantidad_referencia: null,
        cantidad_presupuestada: null,
        precio_unitario_documentado: null,
        diferencia: null,
        variacion_porcentual: null,
        impacto_economico: null,
        formula_aplicada: null,
        norma: `${metradosNorm.code} / ${g050Norm.code}`,
        version_normativa: `${metradosNorm.approvalDocument} / ${g050Norm.approvalDocument}`,
        numeral: 'OE.1.2',
        pagina_normativa: 23,
        evidencia_textual: `Se inspeccionaron ${budgetItems.length} partidas del presupuesto (alcance: ${context.budgetScope}) buscando términos SST, PSST, EPI, EPP, EPC, señalización y G.050 sin hallar correspondencia.`,
        url_oficial: metradosNorm.officialUrl,
        recomendacion:
          'Verificar si la partida SST está en Gastos Generales o anexo externo; de no existir, incorporar OE.1.2.1 (Plan PSST, EPI/EPP, EPC, señalización, capacitación) y OE.1.2.2 (emergencias).',
        limitaciones:
          'Requiere confirmación de que no existe un presupuesto independiente de SST o subcontrato específico.',
        necesidad_revision_profesional: true,
        evidencia_validada: true,
      });
    }
  }

  // =========================================================================
  // REGLA 5: Resistencia de concreto estructural f'c (RNE E.060 / OE.2.3)
  // =========================================================================
  for (const spec of specItems) {
    const specAttrs = extractTechnicalAttributes(`${spec.name} ${spec.description ?? ''}`);
    if (specAttrs.fcKgCm2 === null) continue;
    const matchBud = budgetItems.find(
      (b) =>
        (spec.code && b.code && spec.code.trim().toLowerCase() === b.code.trim().toLowerCase()) ||
        normalizeText(b.name).includes(normalizeText(spec.name).split(' ').slice(0, 3).join(' ')),
    );
    if (!matchBud) continue;
    const budAttrs = extractTechnicalAttributes(`${matchBud.name} ${matchBud.description ?? ''}`);
    if (budAttrs.fcKgCm2 === null) continue;

    normsUsed.add('RNE-E060');
    normsUsed.add('MVCS-RD-073-2010');

    if (budAttrs.fcKgCm2 < specAttrs.fcKgCm2) {
      applicableNonConforming++;
      observations.push({
        observation_id: nextId('norm-fc'),
        project_id: context.projectId,
        audit_id: auditId,
        rule_id: 'RULE-RNE-E060-FC',
        tipo_observacion: 'resistencia_concreto_fc',
        estado_verificacion: 'NO_CONFORME_DOCUMENTAL_VERIFICADO',
        severidad: 'CRITICA',
        codigo_original_partida: spec.code ?? matchBud.code ?? null,
        codigo_normativo_asociado: 'RNE E.060',
        descripcion: `Reducción de resistencia especificada f'c en "${spec.name}": especificación exige f'c=${specAttrs.fcKgCm2} kg/cm² vs presupuesto f'c=${budAttrs.fcKgCm2} kg/cm²`,
        especialidad: 'OE.2 Estructuras',
        documento_referencia: spec.source.fileName,
        documento_comparado: matchBud.source.fileName,
        pagina_o_fila_referencia: formatLocation(spec),
        pagina_o_fila_comparada: formatLocation(matchBud),
        unidad: spec.unitRaw,
        cantidad_referencia: spec.quantityState === 'ausente' ? null : spec.quantity,
        cantidad_presupuestada: matchBud.quantityState === 'ausente' ? null : matchBud.quantity,
        precio_unitario_documentado: matchBud.unitPrice ?? null,
        diferencia: null,
        variacion_porcentual: null,
        impacto_economico: null,
        formula_aplicada: `f'c_presupuesto (${budAttrs.fcKgCm2}) < f'c_especificado (${specAttrs.fcKgCm2}) kg/cm²`,
        norma: `${e060Norm.code} / ${metradosNorm.code}`,
        version_normativa: e060Norm.approvalDocument,
        numeral: 'OE.2.3 / Resistencia f\'c',
        pagina_normativa: 32,
        evidencia_textual: `Esp: "${spec.source.excerpt}" | Pres: "${matchBud.source.excerpt}"`,
        url_oficial: e060Norm.officialUrl,
        recomendacion: `Corregir el presupuesto y los APU a f'c=${specAttrs.fcKgCm2} kg/cm² conforme a planos estructurales y RNE E.060 antes de iniciar compras o vaciado.`,
        limitaciones:
          'Evaluación documental de especificaciones vs presupuesto; la idoneidad estructural final requiere revisión de planos y memoria de cálculo por ingeniero estructural.',
        necesidad_revision_profesional: true,
        evidencia_validada: true,
      });
    } else {
      applicableConforming++;
    }
  }

  // =========================================================================
  // REGLA 6: Coherencia física de esponjamiento en eliminación (OE.2.1.6, pág. 28)
  // =========================================================================
  const excBud = budgetItems.find((i) => normalizeText(i.name).includes('excavacion'));
  const fillBud = budgetItems.find((i) => normalizeText(i.name).includes('relleno'));
  const dispBud = budgetItems.find((i) => normalizeText(i.name).includes('eliminacion'));

  if (
    excBud &&
    fillBud &&
    dispBud &&
    excBud.quantityState === 'confirmado' &&
    dispBud.quantityState === 'confirmado' &&
    excBud.quantity > fillBud.quantity
  ) {
    normsUsed.add('MVCS-RD-073-2010');
    const netExc = excBud.quantity - fillBud.quantity;
    const impliedBulking = dispBud.quantity / netExc;

    if (impliedBulking > 1.38) {
      applicableNonConforming++;
      observations.push({
        observation_id: nextId('norm-bulking'),
        project_id: context.projectId,
        audit_id: auditId,
        rule_id: 'RULE-OE-2.1.6-BULKING',
        tipo_observacion: 'coherencia_fisica_metrado',
        estado_verificacion: 'REQUIERE_REVISION',
        severidad: 'MEDIA',
        codigo_original_partida: dispBud.code ?? null,
        codigo_normativo_asociado: 'OE.2.1.6',
        descripcion: `Factor de esponjamiento implícito elevado en eliminación (${impliedBulking.toFixed(2)})`,
        especialidad: 'OE.2 Estructuras',
        documento_referencia: excBud.source.fileName,
        documento_comparado: dispBud.source.fileName,
        pagina_o_fila_referencia: formatLocation(excBud),
        pagina_o_fila_comparada: formatLocation(dispBud),
        unidad: dispBud.unitRaw,
        cantidad_referencia: Number((netExc * 1.25).toFixed(2)),
        cantidad_presupuestada: dispBud.quantity,
        precio_unitario_documentado: dispBud.unitPrice ?? null,
        diferencia: Number((dispBud.quantity - netExc * 1.25).toFixed(2)),
        variacion_porcentual: null,
        impacto_economico: null,
        formula_aplicada: `Factor implícito = ${dispBud.quantity} / (${excBud.quantity} − ${fillBud.quantity}) = ${impliedBulking.toFixed(2)}`,
        norma: metradosNorm.code,
        version_normativa: metradosNorm.approvalDocument,
        numeral: 'OE.2.1.6',
        pagina_normativa: 28,
        evidencia_textual: `Exc: "${excBud.source.excerpt}" | Rell: "${fillBud.source.excerpt}" | Elim: "${dispBud.source.excerpt}"`,
        url_oficial: metradosNorm.officialUrl,
        recomendacion: `Verificar tipo de suelo en el Estudio de Mecánica de Suelos (tabla pág. 28: 1.15–1.35 para suelos comunes; >1.40 roca volada). Con factor 1.25 el volumen sería ${(netExc * 1.25).toFixed(2)} m³.`,
        limitaciones:
          'Solo el Estudio de Mecánica de Suelos (EMS) o inspección de campo determina el factor de esponjamiento real del terreno.',
        necesidad_revision_profesional: true,
        evidencia_validada: true,
      });
    } else {
      applicableConforming++;
    }
  }

  // =========================================================================
  // REGLA 7: Ratio neto de ladrillo hueco en losa aligerada (OE.2.3.9.2.4, pág. 38)
  // =========================================================================
  const slabForm = budgetItems.find(
    (i) => normalizeText(i.name).includes('encofrado') && normalizeText(i.name).includes('losa'),
  );
  const slabBricks = budgetItems.find(
    (i) => normalizeText(i.name).includes('ladrillo') && normalizeText(i.name).includes('hueco'),
  );

  if (slabForm && slabBricks && slabForm.quantity > 0 && slabBricks.quantity > 0) {
    normsUsed.add('MVCS-RD-073-2010');
    const ratio = slabBricks.quantity / slabForm.quantity;
    if (ratio >= 8.0 && ratio <= 8.65) {
      applicableConforming++;
      observations.push({
        observation_id: nextId('norm-bricks-ok'),
        project_id: context.projectId,
        audit_id: auditId,
        rule_id: 'RULE-OE-2.3.9.2.4-BRICKS',
        tipo_observacion: 'coherencia_fisica_metrado',
        estado_verificacion: 'CONFORME_EN_REGLA_EVALUADA',
        severidad: 'INFORMATIVA',
        codigo_original_partida: slabBricks.code ?? null,
        codigo_normativo_asociado: 'OE.2.3.9.2.4',
        descripcion: `Ratio neto de ladrillo hueco en losa aligerada conforme (${ratio.toFixed(2)} und/m²)`,
        especialidad: 'OE.2 Estructuras',
        documento_referencia: slabForm.source.fileName,
        documento_comparado: slabBricks.source.fileName,
        pagina_o_fila_referencia: formatLocation(slabForm),
        pagina_o_fila_comparada: formatLocation(slabBricks),
        unidad: slabBricks.unitRaw,
        cantidad_referencia: null,
        cantidad_presupuestada: slabBricks.quantity,
        precio_unitario_documentado: slabBricks.unitPrice ?? null,
        diferencia: null,
        variacion_porcentual: null,
        impacto_economico: null,
        formula_aplicada: `${slabBricks.quantity} und / ${slabForm.quantity} m² = ${ratio.toFixed(2)} und/m² (teórico neto 8.33 und/m²)`,
        norma: metradosNorm.code,
        version_normativa: metradosNorm.approvalDocument,
        numeral: 'OE.2.3.9.2.4',
        pagina_normativa: 38,
        evidencia_textual: `Encofrado: "${slabForm.source.excerpt}" | Ladrillo: "${slabBricks.source.excerpt}"`,
        url_oficial: metradosNorm.officialUrl,
        recomendacion: 'Correcto: mantener el porcentaje de desperdicio únicamente dentro del APU.',
        limitaciones: 'Referencia válida para ladrillo hueco convencional 30×30 cm y viguetas cada 40 cm.',
        necesidad_revision_profesional: false,
        evidencia_validada: true,
      });
    } else {
      applicableNonConforming++;
      observations.push({
        observation_id: nextId('norm-bricks-warn'),
        project_id: context.projectId,
        audit_id: auditId,
        rule_id: 'RULE-OE-2.3.9.2.4-BRICKS',
        tipo_observacion: 'coherencia_fisica_metrado',
        estado_verificacion: 'REQUIERE_REVISION',
        severidad: 'MEDIA',
        codigo_original_partida: slabBricks.code ?? null,
        codigo_normativo_asociado: 'OE.2.3.9.2.4',
        descripcion: `Ratio atípico de ladrillo hueco en losa aligerada (${ratio.toFixed(2)} und/m²)`,
        especialidad: 'OE.2 Estructuras',
        documento_referencia: slabForm.source.fileName,
        documento_comparado: slabBricks.source.fileName,
        pagina_o_fila_referencia: formatLocation(slabForm),
        pagina_o_fila_comparada: formatLocation(slabBricks),
        unidad: slabBricks.unitRaw,
        cantidad_referencia: null,
        cantidad_presupuestada: slabBricks.quantity,
        precio_unitario_documentado: slabBricks.unitPrice ?? null,
        diferencia: null,
        variacion_porcentual: null,
        impacto_economico: null,
        formula_aplicada: `${slabBricks.quantity} und / ${slabForm.quantity} m² = ${ratio.toFixed(2)} und/m²`,
        norma: metradosNorm.code,
        version_normativa: metradosNorm.approvalDocument,
        numeral: 'OE.2.3.9.2.4',
        pagina_normativa: 38,
        evidencia_textual: `Encofrado: "${slabForm.source.excerpt}" | Ladrillo: "${slabBricks.source.excerpt}"`,
        url_oficial: metradosNorm.officialUrl,
        recomendacion: 'Comprobar si el metrado incluyó desperdicio (debe ir en el APU) o si existen ensanches/macizados en planos.',
        limitaciones: 'Requiere revisión de plano de losas aligeradas.',
        necesidad_revision_profesional: true,
        evidencia_validada: true,
      });
    }
  }

  // =========================================================================
  // REGLA 8: Verificación de vigencia E.030 (R.M. 183-2026 / R.M. 217-2026 — Sección 06)
  // =========================================================================
  const hasSeismicStructuralItems = allItems.some((it) =>
    /columna|viga|placa|muro\s+portante|junta\s+sismica|juntas?\s+de\s+dilatacion/i.test(it.name),
  );
  if (hasSeismicStructuralItems) {
    normsUsed.add('RNE-E030');
    const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(context.projectDateIso);
    if (!dateValid) {
      nonVerifiable++;
      observations.push({
        observation_id: nextId('norm-e030-date'),
        project_id: context.projectId,
        audit_id: auditId,
        rule_id: 'RULE-RNE-E030-VERSION',
        tipo_observacion: 'vigencia_normativa_no_determinable',
        estado_verificacion: 'NO_VERIFICABLE',
        severidad: 'MEDIA',
        codigo_original_partida: null,
        codigo_normativo_asociado: 'RNE E.030',
        descripcion: 'Vigencia aplicable de RNE E.030 no determinable sin fecha válida de expediente',
        especialidad: 'OE.2 Estructuras',
        documento_referencia: null,
        documento_comparado: null,
        pagina_o_fila_referencia: null,
        pagina_o_fila_comparada: null,
        unidad: null,
        cantidad_referencia: null,
        cantidad_presupuestada: null,
        precio_unitario_documentado: null,
        diferencia: null,
        variacion_porcentual: null,
        impacto_economico: null,
        formula_aplicada: null,
        norma: e030Norm.code,
        version_normativa: e030Norm.approvalDocument,
        numeral: 'Disposiciones transitorias 2026',
        pagina_normativa: null,
        evidencia_textual: `Fecha de proyecto inválida o ausente ("${context.projectDateIso}"). No se puede definir si rige R.M. 355-2018-VIVIENDA o las modificatorias R.M. 183-2026-VIVIENDA y R.M. 217-2026-VIVIENDA.`,
        url_oficial: e030Norm.officialUrl,
        recomendacion: 'Registrar la fecha oficial de presentación/licencia del expediente para determinar la versión vigente de E.030.',
        limitaciones: 'Conclusión sobre E.030 suspendida conforme a la política de control de versiones normativas.',
        necesidad_revision_profesional: true,
        evidencia_validada: true,
      });
    } else if (context.projectDateIso >= '2026-01-01') {
      observations.push({
        observation_id: nextId('norm-e030-2026'),
        project_id: context.projectId,
        audit_id: auditId,
        rule_id: 'RULE-RNE-E030-VERSION',
        tipo_observacion: 'vigencia_normativa_no_determinable',
        estado_verificacion: 'REQUIERE_REVISION',
        severidad: 'INFORMATIVA',
        codigo_original_partida: null,
        codigo_normativo_asociado: 'RNE E.030',
        descripcion: 'Verificar vigencia y régimen transitorio de RNE E.030 (R.M. 183-2026-VIVIENDA y R.M. 217-2026-VIVIENDA)',
        especialidad: 'OE.2 Estructuras',
        documento_referencia: null,
        documento_comparado: null,
        pagina_o_fila_referencia: null,
        pagina_o_fila_comparada: null,
        unidad: null,
        cantidad_referencia: null,
        cantidad_presupuestada: null,
        precio_unitario_documentado: null,
        diferencia: null,
        variacion_porcentual: null,
        impacto_economico: null,
        formula_aplicada: null,
        norma: e030Norm.code,
        version_normativa: 'R.M. 355-2018-VIVIENDA / R.M. 183-2026-VIVIENDA / R.M. 217-2026-VIVIENDA',
        numeral: 'Actualización 2026',
        pagina_normativa: null,
        evidencia_textual: `Proyecto fechado en ${context.projectDateIso} con elementos estructurales sismorresistentes. ${e030Norm.transitionalProvisions ?? ''}`,
        url_oficial: e030Norm.officialUrl,
        recomendacion: 'Confirmar con el ingeniero estructural la versión de E.030 aplicada en la memoria de cálculo según fecha de trámite municipal.',
        limitaciones: 'Una auditoría de metrados/presupuesto no verifica diseño sismorresistente ni deriva de entrepiso.',
        necesidad_revision_profesional: true,
        evidencia_validada: true,
      });
    }
  }

  // =========================================================================
  // REGLA 9: Precios unitarios ausentes o en cero en presupuesto
  // =========================================================================
  const missingPriceItems = budgetItems.filter(
    (b) => b.unitPriceState === 'ausente' || b.unitPriceState === 'cero' || b.unitPrice === undefined || b.unitPrice <= 0,
  );
  if (budgetItems.length > 0 && missingPriceItems.length > 0) {
    applicableNonConforming++;
    observations.push({
      observation_id: nextId('norm-pu'),
      project_id: context.projectId,
      audit_id: auditId,
      rule_id: 'RULE-EXP-PU-COMPLETENESS',
      tipo_observacion: 'precio_sin_sustento',
      estado_verificacion: 'REQUIERE_REVISION',
      severidad: missingPriceItems.length === budgetItems.length ? 'ALTA' : 'MEDIA',
      codigo_original_partida: missingPriceItems[0]?.code ?? null,
      codigo_normativo_asociado: null,
      descripcion: `${missingPriceItems.length} partida(s) del presupuesto sin precio unitario documentado`,
      especialidad: 'Costos y Presupuestos',
      documento_referencia: null,
      documento_comparado: missingPriceItems[0]?.source.fileName ?? null,
      pagina_o_fila_referencia: null,
      pagina_o_fila_comparada: formatLocation(missingPriceItems[0]),
      unidad: null,
      cantidad_referencia: null,
      cantidad_presupuestada: null,
      precio_unitario_documentado: null,
      diferencia: null,
      variacion_porcentual: null,
      impacto_economico: null,
      formula_aplicada: null,
      norma: metradosNorm.code,
      version_normativa: metradosNorm.approvalDocument,
      numeral: 'Estructura de presupuesto',
      pagina_normativa: 5,
      evidencia_textual: `Partidas sin precio unitario > 0: ${missingPriceItems
        .slice(0, 4)
        .map((z) => z.name)
        .join(', ')}.`,
      url_oficial: metradosNorm.officialUrl,
      recomendacion: 'Completar los Análisis de Precios Unitarios (APU) vigentes antes de cuantificar el valor referencial.',
      limitaciones: 'El impacto económico de partidas sin PU se clasifica como No cuantificable.',
      necesidad_revision_profesional: true,
      evidencia_validada: true,
    });
  } else if (budgetItems.length > 0) {
    applicableConforming++;
  }

  // Keep reference to checkedCatalogUnits / compliantCatalogUnits in case needed
  void checkedCatalogUnits;
  void compliantCatalogUnits;

  return {
    observations,
    applicabilitySummary: {
      applicableEvaluatedConclusive: applicableConforming + applicableNonConforming,
      applicableConforming,
      applicableNonConforming,
      nonVerifiable,
      indeterminateApplicability,
      notApplicable,
    },
    normsUsedIds: Array.from(normsUsed),
  };
}

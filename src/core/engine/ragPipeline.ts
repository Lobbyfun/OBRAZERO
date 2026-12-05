import { METRADOS_OE_CATALOG, type MetradosCatalogEntry } from '@/core/rules/metradosNorma';
import {
  evaluateNormApplicability,
  OFFICIAL_NORMATIVE_LIBRARY,
  type OfficialNormVersionRecord,
} from './regulatoryLibrary';
import { scanAndNeutralizeUntrustedText } from './securityGuard';
import { validateObservationsEvidence } from './evidenceValidator';
import type { AuditObservationV2, NormalizedLineItem, ProjectAuditContext } from './types';

export interface RagRetrievedFragment {
  sourceType: 'norma_oficial' | 'catalogo_metrados' | 'documento_proyecto';
  id: string;
  title: string;
  excerpt: string;
  pageOrLocation: string | null;
  officialUrl: string | null;
  version: string | null;
}

export interface RagQueryInput {
  query: string;
  context: ProjectAuditContext;
  projectItems: NormalizedLineItem[];
  /** Optional external AI explanation callback; falls back cleanly to deterministic synthesis if unavailable/error */
  aiExplainer?: (promptPayload: {
    sanitizedQuery: string;
    fragments: RagRetrievedFragment[];
  }) => Promise<{ explanation: string; citedNormIds: string[] }>;
}

export interface RagQueryOutput {
  status: 'VERIFICADO_CON_FUENTES' | 'NO_VERIFICABLE' | 'ABSTENCION_SEGURIDAD';
  explanation: string;
  retrievedFragments: RagRetrievedFragment[];
  applicableNorms: OfficialNormVersionRecord[];
  citationCheckPassed: boolean;
  promptInjectionBlocked: boolean;
  aiFallbackUsed: boolean;
  limitations: string[];
}

const RAG_STOP_WORDS = new Set([
  'de',
  'la',
  'el',
  'en',
  'para',
  'por',
  'que',
  'con',
  'los',
  'las',
  'del',
  'una',
  'uno',
  'unos',
  'unas',
  'como',
  'cual',
  'segun',
  'sobre',
  'este',
  'esta',
  'exige',
  'unidad',
  'norma',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9.\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !RAG_STOP_WORDS.has(t));
}

/**
 * Pipeline RAG de 9 pasos obligatorios (Sección 12):
 * 1. Recibir consulta y neutralizar inyecciones
 * 2. Determinar normas potencialmente aplicables
 * 3. Recuperar fragmentos de fuentes oficiales
 * 4. Verificar versión y vigencia
 * 5. Recuperar evidencia de documentos del proyecto
 * 6. Validar consistencia determinista
 * 7. Generar explicación técnica (determinista o IA con fallback seguro)
 * 8. Validar automáticamente las citas contra la biblioteca oficial
 * 9. Emitir resultado fundamentado o abstenerse ("No verificable con la documentación disponible")
 */
export async function executeGroundedRagQuery(input: RagQueryInput): Promise<RagQueryOutput> {
  const limitations: string[] = [];

  // Step 1: Receive query & defend against prompt injection
  const scan = scanAndNeutralizeUntrustedText(input.query);
  if (scan.flagged) {
    return {
      status: 'ABSTENCION_SEGURIDAD',
      explanation:
        'Consulta bloqueada por contener instrucciones no ejecutables o intento de anulación normativa. Todo texto de entrada se trata únicamente como datos.',
      retrievedFragments: [],
      applicableNorms: [],
      citationCheckPassed: true,
      promptInjectionBlocked: true,
      aiFallbackUsed: false,
      limitations: [
        `Patrones detectados y neutralizados: ${scan.matches.map((m) => m.description).join('; ')}.`,
      ],
    };
  }

  const tokens = tokenize(scan.sanitizedText);
  if (tokens.length === 0) {
    return {
      status: 'NO_VERIFICABLE',
      explanation: 'No verificable con la documentación disponible: consulta vacía o sin términos técnicos identificables.',
      retrievedFragments: [],
      applicableNorms: [],
      citationCheckPassed: true,
      promptInjectionBlocked: false,
      aiFallbackUsed: false,
      limitations: ['Formula una consulta específica sobre una partida, unidad o norma RNE/MVCS.'],
    };
  }

  // Steps 2–4: Retrieve official norms ranked by relevance & verify applicability + version validity
  const applicableNorms: OfficialNormVersionRecord[] = [];
  const retrievedFragments: RagRetrievedFragment[] = [];

  const rankedNorms = Object.values(OFFICIAL_NORMATIVE_LIBRARY)
    .map((norm) => {
      const idLower = norm.id.toLowerCase();
      const codeLower = norm.code.toLowerCase();
      const searchable = tokenize(
        `${norm.id} ${norm.code} ${norm.officialName} ${norm.evidenceSummary}`,
      );
      let score = 0;
      for (const t of tokens) {
        if (idLower === t || codeLower.includes(t)) score += 10;
        else if (searchable.some((s) => s === t || (t.length >= 4 && s.includes(t)))) score += 2;
      }
      return { norm, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  for (const { norm } of rankedNorms) {
    const app = evaluateNormApplicability(norm.id, input.context);
    if (!app || app.applicable === 'no') continue;

    if (app.applicable === 'indeterminado') {
      limitations.push(app.reason);
      continue;
    }

    applicableNorms.push(norm);
    retrievedFragments.push({
      sourceType: 'norma_oficial',
      id: norm.id,
      title: `${norm.code} — ${norm.officialName}`,
      excerpt: norm.evidenceSummary,
      pageOrLocation: norm.printedNumberingNote,
      officialUrl: norm.officialUrl,
      version: norm.approvalDocument,
    });
  }

  // Also retrieve top-ranked matching entries from RD 073-2010 Metrados catalog
  const metradosNorm = OFFICIAL_NORMATIVE_LIBRARY['MVCS-RD-073-2010'];
  const matchedCatalog: MetradosCatalogEntry[] = METRADOS_OE_CATALOG.map((entry) => {
    const oeLower = entry.oeCode.toLowerCase();
    const searchable = tokenize(`${entry.oeCode} ${entry.title} ${entry.keywords.join(' ')}`);
    let score = 0;
    for (const t of tokens) {
      if (oeLower === t || oeLower.endsWith(t)) score += 100;
      else if (searchable.some((s) => s === t || (t.length >= 4 && (s.includes(t) || t.includes(s))))) score += 5;
    }
    return { entry, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((x) => x.entry);

  for (const entry of matchedCatalog) {
    if (!applicableNorms.some((n) => n.id === metradosNorm.id)) {
      applicableNorms.push(metradosNorm);
    }
    retrievedFragments.push({
      sourceType: 'catalogo_metrados',
      id: entry.oeCode,
      title: `${entry.oeCode} — ${entry.title}`,
      excerpt: `Unidad reglamentaria: ${entry.officialUnitLabel}. ${entry.measurementRule}`,
      pageOrLocation: `Pág. física ${entry.normaPage}`,
      officialUrl: metradosNorm.officialUrl,
      version: metradosNorm.approvalDocument,
    });
  }

  // Step 5: Retrieve evidence from uploaded project documents
  const matchedProjectItems = input.projectItems
    .filter((it) => {
      const searchable = tokenize(`${it.code ?? ''} ${it.name} ${it.description ?? ''}`);
      return tokens.some((t) => searchable.some((s) => s.includes(t) || t.includes(s)));
    })
    .slice(0, 6);

  for (const item of matchedProjectItems) {
    retrievedFragments.push({
      sourceType: 'documento_proyecto',
      id: item.id,
      title: `${item.code ? `[${item.code}] ` : ''}${item.name}`,
      excerpt: item.source.excerpt,
      pageOrLocation: item.source.page
        ? `${item.source.fileName} · pág. ${item.source.page}`
        : item.source.row
          ? `${item.source.fileName} · fila ${item.source.row}`
          : item.source.fileName,
      officialUrl: null,
      version: null,
    });
  }

  // Step 9 early abstention when zero official or project evidence was retrieved
  if (retrievedFragments.length === 0) {
    return {
      status: 'NO_VERIFICABLE',
      explanation:
        'No verificable con la documentación disponible: no se hallaron fragmentos oficiales ni partidas del proyecto que respalden esta consulta.',
      retrievedFragments: [],
      applicableNorms: [],
      citationCheckPassed: true,
      promptInjectionBlocked: false,
      aiFallbackUsed: false,
      limitations: [
        'OBRA ZERO se abstiene de responder sin fragmentos verificados de fuentes oficiales o del expediente.',
      ],
    };
  }

  // Step 7: Synthesize explanation (optional external AI with deterministic fallback on network/API failure)
  let explanation = '';
  let citedNormIds: string[] = applicableNorms.map((n) => n.id);
  let aiFallbackUsed = false;

  if (input.aiExplainer) {
    try {
      const aiRes = await input.aiExplainer({
        sanitizedQuery: scan.sanitizedText,
        fragments: retrievedFragments,
      });
      explanation = aiRes.explanation;
      citedNormIds = aiRes.citedNormIds;
    } catch {
      aiFallbackUsed = true;
      limitations.push(
        'Servicio de explicación asistida no disponible temporalmente; se emitió síntesis determinista basada exclusivamente en los fragmentos recuperados.',
      );
    }
  }

  if (!explanation) {
    const normSummary = retrievedFragments
      .filter((f) => f.sourceType !== 'documento_proyecto')
      .map((f) => `${f.title} (${f.pageOrLocation ?? f.version ?? 'fuente oficial'}): ${f.excerpt}`)
      .join(' ');
    const docSummary = retrievedFragments
      .filter((f) => f.sourceType === 'documento_proyecto')
      .map((f) => `[${f.pageOrLocation}] ${f.excerpt}`)
      .join(' | ');
    explanation = [
      normSummary ? `Base normativa verificada: ${normSummary}` : null,
      docSummary ? `Evidencia del expediente: ${docSummary}` : null,
    ]
      .filter(Boolean)
      .join('\n');
  }

  // Step 8: Validate every cited norm against OFFICIAL_NORMATIVE_LIBRARY
  const syntheticCheckObs: AuditObservationV2[] = citedNormIds.map((nid, idx) => {
    const rec = OFFICIAL_NORMATIVE_LIBRARY[nid];
    return {
      observation_id: `rag-cite-${idx}`,
      project_id: input.context.projectId,
      audit_id: 'rag-query',
      rule_id: 'RAG-CITATION-GATE',
      tipo_observacion: 'codificacion_normativa',
      estado_verificacion: 'CONFORME_EN_REGLA_EVALUADA',
      severidad: 'INFORMATIVA',
      codigo_original_partida: null,
      codigo_normativo_asociado: nid,
      descripcion: 'Validación de cita RAG',
      especialidad: null,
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
      norma: rec ? rec.code : nid,
      version_normativa: rec?.approvalDocument ?? null,
      numeral: null,
      pagina_normativa: null,
      evidencia_textual: explanation,
      url_oficial: rec?.officialUrl ?? null,
      recomendacion: 'Revisar la fuente oficial citada.',
      limitaciones: 'Síntesis asistida sujeta a validación profesional.',
      necesidad_revision_profesional: true,
      evidencia_validada: false,
    };
  });

  const citationValidation = validateObservationsEvidence(syntheticCheckObs);
  const citationCheckPassed = citationValidation.rejectedCitationsCount === 0;

  if (!citationCheckPassed) {
    return {
      status: 'NO_VERIFICABLE',
      explanation:
        'No verificable con la documentación disponible: la respuesta contenía citas normativas inexistentes en la biblioteca oficial y fue bloqueada automáticamente.',
      retrievedFragments,
      applicableNorms,
      citationCheckPassed: false,
      promptInjectionBlocked: false,
      aiFallbackUsed,
      limitations: [
        ...limitations,
        `Se bloquearon ${citationValidation.rejectedCitationsCount} cita(s) normativa(s) no verificadas.`,
      ],
    };
  }

  return {
    status: 'VERIFICADO_CON_FUENTES',
    explanation,
    retrievedFragments,
    applicableNorms,
    citationCheckPassed: true,
    promptInjectionBlocked: false,
    aiFallbackUsed,
    limitations: [
      ...limitations,
      'Orientación técnica respaldada por fuentes oficiales; la interpretación legal y responsabilidad final corresponden al profesional competente.',
    ],
  };
}

import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink, Search, X } from 'lucide-react';
import { EngineBadge } from '@/components/ui/Badges';
import { runAuditOrchestratorV2 } from '@/core/engine/auditOrchestrator';
import { OFFICIAL_NORMATIVE_LIBRARY } from '@/core/engine/regulatoryLibrary';
import type { AuditObservationV2, ZeroAuditV2Result } from '@/core/engine/types';
import { METRADOS_OE_CATALOG } from '@/core/rules/metradosNorma';
import type { ZeroAuditRun } from '@/types/domain';
import { formatPen } from '@/utils/format';

interface NormaMetradosPanelProps {
  run: ZeroAuditRun;
}

type IssueFilter = 'todas' | 'CRITICA' | 'ALTA' | 'MEDIA' | 'CONFORME' | 'NO_VERIFICABLE';

function formatPctOrNA(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'No calculable';
  return `${value.toFixed(1).replace(/\.0$/, '')}%`;
}

/**
 * Panel Ejecutivo OBRA ZERO ENGINE V2.0 (Secciones 15 y 16).
 * - Indicadores diferenciados reales (C, K, T) sin porcentajes ficticios.
 * - Desglose económico separado (Excesos, Déficits, Impacto neto, Exposición absoluta, No cuantificables).
 * - Registro rayado de observaciones normativas con enlace oficial verificable y estado canónico.
 */
export function NormaMetradosPanel({ run }: NormaMetradosPanelProps) {
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [issueFilter, setIssueFilter] = useState<IssueFilter>('todas');
  const [expandedAll, setExpandedAll] = useState(false);
  const [query, setQuery] = useState('');

  const v2: ZeroAuditV2Result = useMemo(
    () =>
      run.v2 ??
      runAuditOrchestratorV2({
        ownerUid: run.ownerUid,
        projectId: run.projectId,
        runId: run.id,
        specItems: run.specItems,
        budgetItems: run.budgetItems,
        durationMs: run.summary.durationMs,
      }),
    [run],
  );

  const normativeObservations: AuditObservationV2[] = useMemo(
    () =>
      v2.observations.filter((o) =>
        [
          'unidad_normativa',
          'seguridad_salud_sst',
          'resistencia_concreto_fc',
          'coherencia_fisica_metrado',
          'juntas_dilatacion',
          'precio_sin_sustento',
          'vigencia_normativa_no_determinable',
          'codificacion_normativa',
          'inyeccion_prompt_detectada',
          'parcial_inconsistente',
          'duplicado_codigo',
          'agrupacion_detectada',
          'dato_ausente_o_ambiguo',
        ].includes(o.tipo_observacion),
      ),
    [v2.observations],
  );

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return METRADOS_OE_CATALOG;
    return METRADOS_OE_CATALOG.filter(
      (e) =>
        e.oeCode.toLowerCase().includes(q) ||
        e.title.toLowerCase().includes(q) ||
        e.specialty.toLowerCase().includes(q) ||
        e.officialUnitLabel.toLowerCase().includes(q) ||
        e.measurementRule.toLowerCase().includes(q),
    );
  }, [query]);

  const criticalCount = normativeObservations.filter((i) => i.severidad === 'CRITICA').length;
  const highCount = normativeObservations.filter((i) => i.severidad === 'ALTA').length;
  const mediumCount = normativeObservations.filter(
    (i) => i.severidad === 'MEDIA' || i.severidad === 'BAJA',
  ).length;
  const nonVerifCount = normativeObservations.filter(
    (i) => i.estado_verificacion === 'NO_VERIFICABLE',
  ).length;
  const okCount = normativeObservations.filter(
    (i) => i.estado_verificacion === 'CONFORME_EN_REGLA_EVALUADA',
  ).length;

  const filteredIssues = useMemo(() => {
    switch (issueFilter) {
      case 'CRITICA':
        return normativeObservations.filter((i) => i.severidad === 'CRITICA');
      case 'ALTA':
        return normativeObservations.filter((i) => i.severidad === 'ALTA');
      case 'MEDIA':
        return normativeObservations.filter((i) => i.severidad === 'MEDIA' || i.severidad === 'BAJA');
      case 'NO_VERIFICABLE':
        return normativeObservations.filter((i) => i.estado_verificacion === 'NO_VERIFICABLE');
      case 'CONFORME':
        return normativeObservations.filter(
          (i) => i.estado_verificacion === 'CONFORME_EN_REGLA_EVALUADA',
        );
      default:
        return normativeObservations;
    }
  }, [normativeObservations, issueFilter]);

  const visibleIssues = expandedAll ? filteredIssues : filteredIssues.slice(0, 5);

  const cVal = v2.indicators.cumplimiento_reglas_evaluadas;
  const kVal = v2.indicators.cobertura_normativa;
  const tVal = v2.indicators.trazabilidad_documental;

  // 20-segment drafting scale driven strictly by real C indicator (or 0 when null)
  const filledSegments = cVal !== null ? Math.round(cVal / 5) : 0;
  const scoreTone =
    cVal === null
      ? { text: 'text-[#5C6B78]', seg: 'bg-[#5C6B78]', verdict: 'Sin reglas concluyentes' }
      : criticalCount > 0
        ? { text: 'text-[#B91C1C]', seg: 'bg-[#DC2626]', verdict: `${criticalCount} críticas vigentes` }
        : cVal >= 90
          ? { text: 'text-[#15803D]', seg: 'bg-[#15803D]', verdict: 'Conforme en reglas' }
          : { text: 'text-[#B45309]', seg: 'bg-[#EE690B]', verdict: 'Requiere revisión' };

  const totalCompared = Math.max(
    1,
    v2.counts.comparableItems + v2.counts.ambiguousItems + v2.counts.unmatchedItems + v2.counts.incompatibleUnitsCount,
  );
  const okQtyCount = Math.max(0, v2.counts.comparableItems - v2.counts.excessCount - v2.counts.deficitCount);
  const pctOk = (okQtyCount / totalCompared) * 100;
  const pctVar = ((v2.counts.excessCount + v2.counts.deficitCount) / totalCompared) * 100;
  const pctBlock =
    ((v2.counts.incompatibleUnitsCount + v2.counts.ambiguousItems + v2.counts.unmatchedItems) / totalCompared) * 100;

  return (
    <div data-stagger className="space-y-4">
      {/* Asymmetric 12-Column Engineering Verdict Band (stacks cleanly below xl so nothing clips on laptops) */}
      <div className="grid xl:grid-cols-12 gap-4 items-stretch">
        {/* Left 7 cols: Obsidian Command Plate — Separated Deterministic Economics (Section 09) */}
        <section className="xl:col-span-7 min-w-0 drafting-grid-dark rounded-md border border-[#2E3E4B]/70 border-l-[3px] border-l-[#EE690B] text-[#EEF4FA] flex flex-col justify-between overflow-hidden">
          <div className="px-5 py-3 border-b border-[#BBD3EB]/10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <EngineBadge engine={run.engineUsed} />
              <span className="font-mono-tech text-[11px] text-[#7F95AB]">
                {v2.counts.specItemsExtracted} esp. · {v2.counts.budgetItemsExtracted} pres. ·{' '}
                {v2.counts.comparableItems} comparables
              </span>
            </div>
            <div className="flex items-center gap-3 font-mono-tech text-[11px] text-[#7F95AB]">
              <span>Alcance: {v2.context.budgetScope}</span>
              <span>·</span>
              <span>{v2.context.nature}</span>
              <span>·</span>
              <span>{v2.durationMs} ms</span>
            </div>
          </div>

          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
            <div className="space-y-1">
              <div className="text-xs text-[#BBD3EB]/75">
                Exposición económica documental absoluta (Costo Directo)
              </div>
              <div className="font-mono-tech text-[32px] leading-none font-medium tracking-[-0.03em] text-white tabular-nums">
                {formatPen(v2.economic.exposicion_economica_absoluta)}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-tech text-[11px] pt-1">
                <span className="text-[#EE690B]">
                  Excesos: {formatPen(v2.economic.excesos_cuantificados)}
                </span>
                <span className="text-[#BBD3EB]">
                  Déficits: {formatPen(v2.economic.deficits_cuantificados)}
                </span>
                <span className="text-[#7F95AB]">
                  Neto (Qp−Qr): {v2.economic.impacto_neto >= 0 ? '+' : ''}
                  {formatPen(v2.economic.impacto_neto)}
                </span>
              </div>
            </div>

            {/* Proportional Audit Distribution */}
            <div className="sm:w-52 space-y-2 shrink-0">
              <div className="flex items-center justify-between font-mono-tech text-[11px] text-[#BBD3EB]/80">
                <span>Partidas auditadas</span>
                <span>{v2.counts.specItemsExtracted}</span>
              </div>
              <div className="h-2 w-full bg-[#16202A] flex overflow-hidden rounded-[2px]">
                {pctOk > 0 && <div style={{ width: `${pctOk}%` }} className="h-full bg-[#4ADE80]/80" />}
                {pctVar > 0 && <div style={{ width: `${pctVar}%` }} className="h-full bg-[#EE690B]" />}
                {pctBlock > 0 && <div style={{ width: `${pctBlock}%` }} className="h-full bg-[#DC2626]" />}
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#7F95AB]">
                <span>Ok {okQtyCount}</span>
                <span>Var {v2.counts.excessCount + v2.counts.deficitCount}</span>
                <span>Rev {v2.counts.incompatibleUnitsCount + v2.counts.ambiguousItems + v2.counts.unmatchedItems}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 border-t border-[#BBD3EB]/10 divide-y sm:divide-y-0 sm:divide-x divide-[#BBD3EB]/10 bg-[#070A0D]/55">
            <div className="px-3 py-2.5 min-w-0">
              <div className="text-[10px] text-[#7F95AB]">Excesos</div>
              <div className="font-mono-tech text-sm font-medium text-[#EE690B] tabular-nums mt-0.5">
                {v2.counts.excessCount}
              </div>
            </div>
            <div className="px-3.5 py-2.5">
              <div className="text-[10px] text-[#7F95AB]">Déficits</div>
              <div className="font-mono-tech text-sm font-medium text-white tabular-nums mt-0.5">
                {v2.counts.deficitCount}
              </div>
            </div>
            <div className="px-3.5 py-2.5">
              <div className="text-[10px] text-[#7F95AB]">Pos. omisión</div>
              <div className="font-mono-tech text-sm font-medium text-[#F87171] tabular-nums mt-0.5">
                {v2.counts.possibleOmissionsCount}
              </div>
            </div>
            <div className="px-3.5 py-2.5">
              <div className="text-[10px] text-[#7F95AB]">Unid. / Amb.</div>
              <div className="font-mono-tech text-sm font-medium text-[#FBBF24] tabular-nums mt-0.5">
                {v2.counts.incompatibleUnitsCount + v2.counts.ambiguousItems}
              </div>
            </div>
            <div className="px-3.5 py-2.5">
              <div className="text-[10px] text-[#7F95AB]">No cuantif.</div>
              <div className="font-mono-tech text-sm font-medium text-[#BBD3EB] tabular-nums mt-0.5">
                {v2.economic.impactos_no_cuantificables + v2.economic.partidas_omitidas_sin_precio}
              </div>
            </div>
          </div>
        </section>

        {/* Right 5 cols: Differentiated Real Indicators C, K, T (Section 15 — zero arbitrary scores) */}
        <section className="xl:col-span-5 min-w-0 bg-white rounded-md border border-[#0B1014]/12 flex flex-col justify-between overflow-hidden">
          <div className="px-4 py-3 border-b border-[#0B1014]/10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-[13px] font-medium text-[#0B1014] whitespace-nowrap">
                Control normativo
              </h2>
              <span className="cite-tag">RD 073-2010</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setVersionsOpen((v) => !v)}
                className="btn-press h-7 inline-flex items-center gap-1 px-2 rounded-[4px] border border-[#0B1014]/12 bg-white hover:bg-[#F3F2EE] text-[11px] font-medium text-[#2E3E4B]"
              >
                Normas ({v2.normativeVersionsUsed.length})
              </button>
              <button
                type="button"
                onClick={() => setCatalogOpen((v) => !v)}
                className="btn-press h-7 inline-flex items-center gap-1 px-2.5 rounded-[4px] border border-[#0B1014]/14 bg-[#F3F2EE] hover:bg-[#EAE8E2] text-[11px] font-medium text-[#0B1014]"
              >
                <span>Catálogo OE</span>
                {catalogOpen ? (
                  <ChevronUp className="w-3.5 h-3.5 text-[#5C6B78]" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-[#5C6B78]" />
                )}
              </button>
            </div>
          </div>

          <div className="px-4 py-3.5 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-2">
              <div className="min-w-0">
                <div className="text-[11px] text-[#5C6B78]">Cumplimiento en reglas (C)</div>
                <div className={`font-mono-tech text-[30px] leading-none font-medium tabular-nums mt-1 ${scoreTone.text}`}>
                  {formatPctOrNA(cVal)}
                </div>
              </div>
              <div className="text-right min-w-0">
                <div className="text-xs font-medium text-[#0B1014]">{scoreTone.verdict}</div>
                <div className="font-mono-tech text-[11px] text-[#5C6B78] mt-0.5">
                  {v2.indicators.reglas_conformes}/{v2.indicators.reglas_evaluadas_con_conclusion} conformes
                </div>
              </div>
            </div>

            {/* 20-Segment Drafting Scale */}
            <div className="space-y-1">
              <div
                className="grid gap-[3px]"
                style={{ gridTemplateColumns: 'repeat(20, minmax(0, 1fr))' }}
                role="meter"
                aria-valuenow={cVal ?? 0}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Cumplimiento sobre reglas aplicables evaluadas"
              >
                {Array.from({ length: 20 }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-2.5 rounded-[1px] ${idx < filledSegments ? scoreTone.seg : 'bg-[#EAE8E2]'}`}
                  />
                ))}
              </div>
              <p className="text-[10.5px] text-[#5C6B78] leading-snug">
                No certifica cumplimiento integral del RNE; refleja únicamente reglas evaluadas con evidencia.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 border-t border-[#0B1014]/10 divide-x divide-[#0B1014]/10 bg-[#FAF9F6]">
            <div className="px-3 py-2.5 min-w-0">
              <div className="text-[11px] text-[#5C6B78] truncate">Cobertura (K)</div>
              <div className="font-mono-tech text-sm font-medium text-[#0B1014] tabular-nums mt-0.5">
                {formatPctOrNA(kVal)}
              </div>
            </div>
            <div className="px-3 py-2.5 min-w-0">
              <div className="text-[11px] text-[#5C6B78] truncate">Trazabilidad (T)</div>
              <div className="font-mono-tech text-sm font-medium text-[#0B1014] tabular-nums mt-0.5">
                {formatPctOrNA(tVal)}
              </div>
            </div>
            <div className="px-3 py-2.5 min-w-0">
              <div className="text-[11px] text-[#5C6B78] truncate">Críticas / Rev.</div>
              <div
                className={`font-mono-tech text-sm font-medium tabular-nums mt-0.5 ${
                  v2.indicators.observaciones_criticas > 0 ? 'text-[#B91C1C]' : 'text-[#2E3E4B]'
                }`}
              >
                {v2.indicators.observaciones_criticas} / {v2.indicators.observaciones_pendientes_revision}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Collapsible Versioned Normative Library Panel (Section 06) */}
      {versionsOpen && (
        <section className="bg-white rounded-md border border-[#0B1014]/14 overflow-hidden">
          <div className="px-5 py-3 bg-[#FAF9F6] border-b border-[#0B1014]/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="cite-tag">Control de versiones</span>
              <h3 className="text-xs font-medium text-[#0B1014]">
                Normativa oficial peruana consultada ({Object.keys(OFFICIAL_NORMATIVE_LIBRARY).length} registradas en biblioteca)
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setVersionsOpen(false)}
              className="h-7 w-7 inline-flex items-center justify-center rounded-[4px] border border-[#0B1014]/12 bg-white hover:bg-[#F3F2EE] text-[#5C6B78]"
              aria-label="Cerrar versiones normativas"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-[#0B1014]/8 max-h-64 overflow-y-auto">
            {Object.values(OFFICIAL_NORMATIVE_LIBRARY).map((norm) => (
              <div
                key={norm.id}
                className="px-5 py-2.5 grid md:grid-cols-[150px_1fr_130px] gap-2 items-baseline text-xs hover:bg-[#FAF9F6]"
              >
                <div className="font-mono-tech font-medium text-[#0B1014]">{norm.code}</div>
                <div className="min-w-0">
                  <div className="font-medium text-[#0B1014]">{norm.officialName}</div>
                  <div className="text-[11px] text-[#5C6B78] mt-0.5">
                    {norm.approvalDocument} · Ámbito: {norm.sectorScope} / {norm.scopeTarget}
                    {norm.modifications.length > 0 &&
                      ` · Modificatorias: ${norm.modifications.map((m) => m.document).join(', ')}`}
                  </div>
                </div>
                <div className="md:text-right flex md:justify-end items-center gap-2 font-mono-tech text-[11px]">
                  <span className="cite-tag">{norm.validityStatus}</span>
                  <a
                    href={norm.officialUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#2E3E4B] hover:text-[#EE690B] inline-flex items-center gap-0.5"
                    title="Abrir fuente oficial"
                  >
                    Oficial
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Collapsible Official MVCS OE.1 - OE.5 Quick Reference Drawer */}
      {catalogOpen && (
        <section className="bg-white rounded-md border border-[#0B1014]/14 overflow-hidden">
          <div className="px-5 py-3 bg-[#FAF9F6] border-b border-[#0B1014]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="cite-tag">RD 073-2010 · 154 págs.</span>
              <h3 className="text-xs font-medium text-[#0B1014]">
                Catálogo oficial de partidas ({METRADOS_OE_CATALOG.length} partidas clave)
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search
                  className="w-3.5 h-3.5 text-[#5C6B78] absolute left-2.5 top-1/2 -translate-y-1/2"
                  strokeWidth={1.5}
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar ej. concreto, OE.1.2, juntas"
                  className="w-full h-8 rounded-[4px] border border-[#0B1014]/15 bg-white pl-8 pr-3 text-xs text-[#0B1014] focus:outline-none focus:border-[#EE690B]"
                />
              </div>
              <button
                type="button"
                onClick={() => setCatalogOpen(false)}
                className="h-8 w-8 inline-flex items-center justify-center rounded-[4px] border border-[#0B1014]/12 bg-white hover:bg-[#F3F2EE] text-[#5C6B78]"
                aria-label="Cerrar catálogo normativo"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-[#0B1014]/8">
            {filteredCatalog.map((entry) => (
              <div
                key={entry.oeCode}
                className="px-5 py-2.5 grid md:grid-cols-[120px_1fr_140px] gap-2 md:gap-4 items-baseline text-xs hover:bg-[#FAF9F6]"
              >
                <div className="font-mono-tech font-medium text-[#0B1014]">{entry.oeCode}</div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-[#0B1014]">{entry.title}</span>
                    {entry.mandatory && (
                      <span className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded-[2px] bg-[#0B1014] text-white">
                        OE.1.2
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#5C6B78] mt-0.5 leading-relaxed">
                    {entry.measurementRule}
                  </p>
                </div>
                <div className="md:text-right font-mono-tech text-[11px] text-[#2E3E4B] whitespace-nowrap">
                  <span>{entry.officialUnitLabel}</span>
                  <span className="text-[#5C6B78] ml-2">Pág. {entry.normaPage}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Ruled Normative Observations Register (Section 13 & 14) */}
      <section className="bg-white rounded-md border border-[#0B1014]/12 overflow-hidden">
        <div className="px-5 py-3 bg-[#FAF9F6] border-b border-[#0B1014]/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h3 className="text-[13px] font-medium text-[#0B1014]">
              Registro de observaciones normativas y de integridad
            </h3>
            <span className="cite-tag">{filteredIssues.length}</span>
          </div>

          <div className="flex flex-wrap items-center gap-1 text-xs">
            {(
              [
                { id: 'todas', label: `Todas (${normativeObservations.length})` },
                { id: 'CRITICA', label: `Críticas (${criticalCount})` },
                { id: 'ALTA', label: `Altas (${highCount})` },
                { id: 'MEDIA', label: `Medias/Bajas (${mediumCount})` },
                { id: 'NO_VERIFICABLE', label: `No verificables (${nonVerifCount})` },
                { id: 'CONFORME', label: `Conformes (${okCount})` },
              ] as { id: IssueFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setIssueFilter(tab.id);
                  setExpandedAll(true);
                }}
                className={`h-7 px-2.5 rounded-[4px] font-medium transition-colors ${
                  issueFilter === tab.id
                    ? 'bg-[#0B1014] text-white'
                    : 'text-[#5C6B78] hover:bg-[#EAE8E2] hover:text-[#0B1014]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {visibleIssues.length === 0 ? (
          <div className="px-5 py-4 text-xs text-[#2E3E4B] flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#15803D]" />
            Sin observaciones normativas en esta categoría.
          </div>
        ) : (
          <div className="divide-y divide-[#0B1014]/8">
            {visibleIssues.map((obs) => {
              const isCritical = obs.severidad === 'CRITICA';
              const isHigh = obs.severidad === 'ALTA';
              const isOk = obs.estado_verificacion === 'CONFORME_EN_REGLA_EVALUADA';
              const isNoVerif = obs.estado_verificacion === 'NO_VERIFICABLE';
              const barCls = isCritical
                ? 'border-l-[#DC2626]'
                : isHigh
                  ? 'border-l-[#EE690B]'
                  : isOk
                    ? 'border-l-[#15803D]'
                    : isNoVerif
                      ? 'border-l-[#5C6B78]'
                      : 'border-l-[#B45309]';
              const tagTextCls = isCritical
                ? 'text-[#B91C1C]'
                : isHigh
                  ? 'text-[#83371D]'
                  : isOk
                    ? 'text-[#15803D]'
                    : 'text-[#5C6B78]';

              return (
                <div
                  key={obs.observation_id}
                  className={`px-5 py-3 border-l-[3px] ${barCls} hover:bg-[#FAF9F6] transition-colors grid md:grid-cols-[140px_minmax(0,1fr)_164px] gap-2 md:gap-4 items-baseline text-xs`}
                >
                  <div className="font-mono-tech text-[11px] text-[#2E3E4B] space-y-0.5">
                    <div className="font-medium text-[#0B1014]">
                      {obs.codigo_normativo_asociado ?? obs.rule_id}
                    </div>
                    <div className="text-[#5C6B78]">
                      {obs.pagina_normativa ? `Pág. física ${obs.pagina_normativa}` : obs.numeral ?? 'Regla V2'}
                    </div>
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="font-medium text-[#0B1014]">{obs.descripcion}</div>
                    <p className="text-[#5C6B78] leading-relaxed">{obs.evidencia_textual}</p>
                    <p className="text-[#2E3E4B] font-medium">{obs.recomendacion}</p>
                    <p className="text-[11px] text-[#5C6B78]">{obs.limitaciones}</p>
                  </div>

                  <div className="md:text-right space-y-1">
                    <div className={`font-mono-tech text-[11px] font-medium ${tagTextCls}`}>
                      {obs.severidad}
                    </div>
                    <div
                      className="font-mono-tech text-[10px] text-[#5C6B78] leading-snug"
                      title={obs.estado_verificacion}
                    >
                      {obs.estado_verificacion === 'CONFORME_EN_REGLA_EVALUADA'
                        ? 'Conforme en regla'
                        : obs.estado_verificacion === 'NO_CONFORME_DOCUMENTAL_VERIFICADO'
                          ? 'No conforme verificado'
                          : obs.estado_verificacion === 'DISCREPANCIA_CUANTITATIVA'
                            ? 'Discrepancia cuantitativa'
                            : obs.estado_verificacion === 'POSIBLE_OMISION'
                              ? 'Posible omisión'
                              : obs.estado_verificacion === 'REQUIERE_REVISION'
                                ? 'Requiere revisión'
                                : obs.estado_verificacion === 'NO_VERIFICABLE'
                                  ? 'No verificable'
                                  : 'No aplica'}
                    </div>
                    {obs.url_oficial && (
                      <a
                        href={obs.url_oficial}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 font-mono-tech text-[10px] text-[#2E3E4B] hover:text-[#EE690B]"
                      >
                        Fuente oficial
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {filteredIssues.length > 5 && (
          <div className="px-5 py-2.5 bg-[#FAF9F6] border-t border-[#0B1014]/8 flex justify-end">
            <button
              type="button"
              onClick={() => setExpandedAll((v) => !v)}
              className="text-xs font-medium text-[#2E3E4B] hover:text-[#EE690B] inline-flex items-center gap-1"
            >
              {expandedAll
                ? 'Mostrar resumen (5)'
                : `Ver las ${filteredIssues.length} observaciones normativas`}
              {expandedAll ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  Loader2,
  Play,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { useApp } from '@/app/AppProvider';
import { NormaMetradosPanel } from '@/components/NormaMetradosPanel';
import { RagConsultantPanel } from '@/components/RagConsultantPanel';
import { ZeroQuickSimulator } from '@/components/ZeroQuickSimulator';
import { CategoryBadge, ReviewStatusBadge } from '@/components/ui/Badges';
import { extractDocumentItems } from '@/core/ai/rumiExtract';
import type { BudgetScope, ProjectNature } from '@/core/engine/types';
import { useWorkbenchEnter } from '@/core/motion/useMotionSystem';
import { runZeroVerificationEngine } from '@/core/rules/zeroEngine';
import { useActiveProjectData } from '@/hooks/useActiveProject';
import type { Finding, ZeroAuditRun } from '@/types/domain';
import { exportFindingsToExcelCsv, exportV2AuditReportToExcelCsv } from '@/utils/exportCsv';
import { createId, formatPen, formatQuantity } from '@/utils/format';

type FilterKind = 'todos' | 'discrepancias' | 'revision' | 'conformes';

const SAMPLE_URLS: Record<string, string> = {
  'Especificaciones_Metrados_Vivienda_Ate_Vitarte.pdf':
    '/samples/Especificaciones_Metrados_Vivienda_Ate_Vitarte.pdf',
  'Presupuesto_Estructuras_Vivienda_Ate_Vitarte.pdf':
    '/samples/Presupuesto_Estructuras_Vivienda_Ate_Vitarte.pdf',
};

export function ZeroPage() {
  const pageRef = useRef<HTMLDivElement | null>(null);
  const { runtime, recordZeroAuditRun, setSelectedFinding, setRfiModalFinding } = useApp();
  const { project, zeroFindings, projectRuns } = useActiveProjectData();
  useWorkbenchEnter(pageRef, [project?.id]);

  const [specFile, setSpecFile] = useState<File | null>(null);
  const [budgetFile, setBudgetFile] = useState<File | null>(null);
  const [ateLoaded, setAteLoaded] = useState(false);
  const [projectNature, setProjectNature] = useState<ProjectNature>('privado');
  const [budgetScope, setBudgetScope] = useState<BudgetScope>('completo');
  const [severityFilter, setSeverityFilter] = useState<'todas' | 'alta' | 'media' | 'info'>('todas');
  const [running, setRunning] = useState(false);
  const [stage, setStage] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [latestRun, setLatestRun] = useState<ZeroAuditRun | null>(projectRuns[0] ?? null);
  const [filter, setFilter] = useState<FilterKind>('todos');

  const displayFindings: Finding[] = useMemo(() => {
    const activeRunIds = latestRun ? new Set(latestRun.findingIds) : null;
    const base = activeRunIds ? zeroFindings.filter((f) => activeRunIds.has(f.id)) : zeroFindings;
    const list = base.length > 0 ? base : zeroFindings;

    const bySeverity =
      severityFilter === 'todas' ? list : list.filter((f) => f.severity === severityFilter);

    switch (filter) {
      case 'discrepancias':
        return bySeverity.filter((f) => f.category === 'deficit' || f.category === 'exceso');
      case 'revision':
        return bySeverity.filter(
          (f) =>
            f.category === 'unidad_incompatible' ||
            f.category === 'partida_ambigua' ||
            f.category === 'sin_correspondencia_presupuesto' ||
            f.category === 'sin_correspondencia_especificacion',
        );
      case 'conformes':
        return bySeverity.filter((f) => f.category === 'conforme');
      default:
        return bySeverity;
    }
  }, [zeroFindings, latestRun, filter, severityFilter]);

  async function loadAteVitarteCase() {
    setErrorMsg(null);
    setAteLoaded(true);
    try {
      const specName = 'Especificaciones_Metrados_Vivienda_Ate_Vitarte.pdf';
      const budgetName = 'Presupuesto_Estructuras_Vivienda_Ate_Vitarte.pdf';
      const [specRes, budgetRes] = await Promise.all([
        fetch(`/samples/${specName}`),
        fetch(`/samples/${budgetName}`),
      ]);
      if (!specRes.ok || !budgetRes.ok) {
        throw new Error('No se pudieron cargar los documentos del expediente Ate Vitarte.');
      }
      const [specBlob, budgetBlob] = await Promise.all([specRes.blob(), budgetRes.blob()]);

      setSpecFile(new File([specBlob], specName, { type: 'application/pdf' }));
      setBudgetFile(new File([budgetBlob], budgetName, { type: 'application/pdf' }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error cargando los documentos de Ate Vitarte.');
    }
  }

  async function handleRunAudit() {
    if (!specFile || !budgetFile || !project) {
      setErrorMsg('Selecciona ambos documentos antes de iniciar la auditoría.');
      return;
    }

    setRunning(true);
    setErrorMsg(null);
    const startedAt = performance.now();

    try {
      setStage('Leyendo especificación técnica...');
      const specResult = await extractDocumentItems({
        file: specFile,
        role: 'especificacion',
        ownerUid: runtime.uid,
        projectId: project.id,
      });
      if (!specResult.ok) {
        setErrorMsg(specResult.message);
        return;
      }

      setStage('Leyendo presupuesto de obra...');
      const budgetResult = await extractDocumentItems({
        file: budgetFile,
        role: 'presupuesto',
        ownerUid: runtime.uid,
        projectId: project.id,
      });
      if (!budgetResult.ok) {
        setErrorMsg(budgetResult.message);
        return;
      }

      setStage('Verificando unidades y norma OE...');
      const runId = createId('run-z');
      const totalDurationMs = Math.round(performance.now() - startedAt);
      const verified = runZeroVerificationEngine(
        {
          ownerUid: runtime.uid,
          projectId: project.id,
          runId,
          specItems: specResult.items,
          budgetItems: budgetResult.items,
          context: {
            nature: projectNature,
            category: 'edificacion',
            budgetScope,
            projectDateIso: new Date().toISOString().slice(0, 10),
          },
        },
        totalDurationMs,
      );

      const combinedWarnings = Array.from(
        new Set([...specResult.warnings, ...budgetResult.warnings]),
      );

      const run: ZeroAuditRun = {
        id: runId,
        ownerUid: runtime.uid,
        projectId: project.id,
        specDocument: specResult.metadata,
        budgetDocument: budgetResult.metadata,
        specItems: specResult.items,
        budgetItems: budgetResult.items,
        findingIds: verified.findings.map((f) => f.id),
        summary: verified.summary,
        engineUsed: specResult.engineUsed,
        warnings: combinedWarnings,
        normativeAudit: verified.normativeAudit,
        v2: verified.v2,
        createdAt: new Date().toISOString(),
      };

      await recordZeroAuditRun(run, verified.findings);
      setLatestRun(run);
      setFilter('todos');
    } catch (err) {
      setErrorMsg(
        `Error durante la auditoría: ${err instanceof Error ? err.message : 'Intenta nuevamente'}.`,
      );
    } finally {
      setRunning(false);
      setStage('');
    }
  }

  const specDownloadUrl = specFile ? SAMPLE_URLS[specFile.name] : undefined;
  const budgetDownloadUrl = budgetFile ? SAMPLE_URLS[budgetFile.name] : undefined;

  return (
    <div ref={pageRef} className="space-y-5 min-w-0">
      {/* Architectural Header + Quiet Segmented Preset Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-0.5">
          <h1 className="text-[24px] leading-[1.15] font-medium tracking-[-0.02em] text-[#0B1014]">
            Auditoría de expedientes
          </h1>
          <p className="text-[13px] text-[#5C6B78]">
            Contraste técnico de especificaciones frente a presupuestos con citas por página y Norma MVCS
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            type="button"
            onClick={() => void loadAteVitarteCase()}
            className={`btn-press h-8 px-3 rounded-[4px] text-xs font-medium border transition-colors ${
              ateLoaded
                ? 'bg-[#0B1014] text-white border-[#0B1014]'
                : 'bg-white hover:bg-[#EAE8E2] text-[#0B1014] border-[#0B1014]/15'
            }`}
          >
            Cargar caso real: Ate Vitarte (PDF)
          </button>
          {(specFile || budgetFile) && (
            <button
              type="button"
              onClick={() => {
                setSpecFile(null);
                setBudgetFile(null);
                setAteLoaded(false);
                setErrorMsg(null);
              }}
              className="btn-press h-8 px-2.5 rounded-[4px] text-xs font-medium border border-[#0B1014]/12 bg-[#FAF9F6] hover:bg-[#EAE8E2] text-[#5C6B78]"
            >
              Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Compact 3-Cell Engineering Intake Console */}
      <section data-stagger className="bg-white rounded-md border border-[#0B1014]/14 overflow-hidden">
        <div className="grid xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] divide-y xl:divide-y-0 xl:divide-x divide-[#0B1014]/10">
          {/* Slot 01: Specifications */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-[#FAF9F6] transition-colors">
            <label className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer">
              <input
                type="file"
                accept=".pdf,.csv,.xlsx,application/pdf,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="sr-only"
                onChange={(e) => {
                  setErrorMsg(null);
                  setAteLoaded(false);
                  setSpecFile(e.target.files?.[0] ?? null);
                }}
              />
              <span className="font-mono-tech text-[11px] text-[#5C6B78] bg-[#F3F2EE] border border-[#0B1014]/12 h-7 w-7 rounded-[3px] inline-flex items-center justify-center shrink-0">
                01
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] text-[#5C6B78]">Especificación técnica o metrados</div>
                {specFile ? (
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono-tech text-xs font-medium text-[#0B1014] truncate">
                      {specFile.name}
                    </span>
                    <span className="font-mono-tech text-[11px] text-[#5C6B78] shrink-0">
                      {(specFile.size / 1024).toFixed(1)} KB
                    </span>
                  </div>
                ) : (
                  <div className="text-xs text-[#2E3E4B] mt-0.5 inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-[#5C6B78]" strokeWidth={1.5} />
                    <span>Cargar PDF, Excel (.xlsx) o CSV</span>
                  </div>
                )}
              </div>
            </label>
            {specDownloadUrl && (
              <a
                href={specDownloadUrl}
                download
                title="Descargar especificación"
                className="h-7 w-7 inline-flex items-center justify-center rounded-[4px] border border-[#0B1014]/12 bg-[#FAF9F6] hover:bg-[#EAE8E2] text-[#2E3E4B] shrink-0"
              >
                <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
              </a>
            )}
          </div>

          {/* Slot 02: Budget */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-[#FAF9F6] transition-colors">
            <label className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer">
              <input
                type="file"
                accept=".pdf,.csv,.xlsx,application/pdf,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="sr-only"
                onChange={(e) => {
                  setErrorMsg(null);
                  setAteLoaded(false);
                  setBudgetFile(e.target.files?.[0] ?? null);
                }}
              />
              <span className="font-mono-tech text-[11px] text-[#5C6B78] bg-[#F3F2EE] border border-[#0B1014]/12 h-7 w-7 rounded-[3px] inline-flex items-center justify-center shrink-0">
                02
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] text-[#5C6B78]">Presupuesto de obra</div>
                {budgetFile ? (
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono-tech text-xs font-medium text-[#0B1014] truncate">
                      {budgetFile.name}
                    </span>
                    <span className="font-mono-tech text-[11px] text-[#5C6B78] shrink-0">
                      {(budgetFile.size / 1024).toFixed(1)} KB
                    </span>
                  </div>
                ) : (
                  <div className="text-xs text-[#2E3E4B] mt-0.5 inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-[#5C6B78]" strokeWidth={1.5} />
                    <span>Cargar PDF, Excel (.xlsx) o CSV</span>
                  </div>
                )}
              </div>
            </label>
            {budgetDownloadUrl && (
              <a
                href={budgetDownloadUrl}
                download
                title="Descargar presupuesto"
                className="h-7 w-7 inline-flex items-center justify-center rounded-[4px] border border-[#0B1014]/12 bg-[#FAF9F6] hover:bg-[#EAE8E2] text-[#2E3E4B] shrink-0"
              >
                <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
              </a>
            )}
          </div>

          {/* Primary Action Cell — Single orange accent on the entire screen */}
          <button
            type="button"
            disabled={running || !specFile || !budgetFile}
            onClick={() => void handleRunAudit()}
            className="btn-press min-h-[54px] xl:min-w-[184px] inline-flex items-center justify-center gap-2 px-5 bg-[#EE690B] hover:bg-[#D45B06] text-white text-[13px] font-medium disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {running ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.6} />
                <span>{stage || 'Auditando...'}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" strokeWidth={1.5} />
                <span>Ejecutar auditoría</span>
              </>
            )}
          </button>
        </div>

        {/* Compact V2 Normative Applicability Context Bar */}
        <div className="border-t border-[#0B1014]/10 bg-[#FAF9F6] px-4 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 min-w-0">
            <label className="inline-flex items-center gap-2 text-[#5C6B78]">
              <span>Naturaleza:</span>
              <select
                value={projectNature}
                onChange={(e) => setProjectNature(e.target.value as ProjectNature)}
                className="h-6 max-w-full rounded-[3px] border border-[#0B1014]/15 bg-white px-2 text-[11px] text-[#0B1014] font-medium"
              >
                <option value="privado">Obra privada (sin Ley 32069)</option>
                <option value="publico">Obra pública (con régimen OECE)</option>
              </select>
            </label>
            <label className="inline-flex items-center gap-2 text-[#5C6B78]">
              <span>Presupuesto:</span>
              <select
                value={budgetScope}
                onChange={(e) => setBudgetScope(e.target.value as BudgetScope)}
                className="h-6 max-w-full rounded-[3px] border border-[#0B1014]/15 bg-white px-2 text-[11px] text-[#0B1014] font-medium"
              >
                <option value="completo">Completo (habilita control OE.1.2)</option>
                <option value="parcial">Parcial (no declara omisión SST)</option>
              </select>
            </label>
          </div>
          <span className="font-mono-tech text-[#5C6B78] shrink-0">
            PDF · Excel (.xlsx) · CSV
          </span>
        </div>

        {errorMsg && (
          <div className="border-t border-[#DC2626]/25 bg-[#FEF2F2] px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#991B1B]">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>{errorMsg}</span>
            </div>
            {specFile && budgetFile && (
              <button
                type="button"
                onClick={() => void handleRunAudit()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] bg-white border border-[#DC2626]/20 text-[#991B1B] font-medium shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                Reintentar
              </button>
            )}
          </div>
        )}
      </section>

      {/* Executive Structural Verdict + MVCS Compliance Instrument & Ruled Register */}
      {latestRun && <NormaMetradosPanel run={latestRun} />}

      {/* Live Grounded RAG Technical Consultant (MVCS / RNE + Active Audit) */}
      <RagConsultantPanel
        run={latestRun}
        context={{
          projectId: project?.id ?? 'proj-ate-vitarte',
          nature: projectNature,
          category: 'edificacion',
          budgetScope,
          projectDateIso: new Date().toISOString().slice(0, 10),
        }}
      />

      {/* Technical Takeoff Ledger (Libro Mayor de Partidas) */}
      <section data-stagger className="bg-white rounded-md border border-[#0B1014]/12 overflow-hidden">
        <div className="px-5 py-3.5 bg-[#FAF9F6] border-b border-[#0B1014]/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-[14px] font-medium text-[#0B1014]">Libro mayor de partidas</h2>
            <span className="cite-tag">{displayFindings.length}</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <select
              aria-label="Filtrar por severidad"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as typeof severityFilter)}
              className="h-7 rounded-[4px] border border-[#0B1014]/14 bg-white px-2 text-xs text-[#2E3E4B] font-medium"
            >
              <option value="todas">Severidad: Todas</option>
              <option value="alta">Alta / Crítica</option>
              <option value="media">Media</option>
              <option value="info">Conformes</option>
            </select>
            {latestRun?.v2 && (
              <button
                type="button"
                onClick={() => exportV2AuditReportToExcelCsv(latestRun, project?.code ?? 'OBRAZERO')}
                className="btn-press h-7 inline-flex items-center gap-1.5 px-2.5 rounded-[4px] border border-[#0B1014]/14 bg-white hover:bg-[#EAE8E2] text-[#0B1014] font-medium"
              >
                <Download className="w-3.5 h-3.5 text-[#EE690B]" strokeWidth={1.5} />
                Excel V2 (30 campos)
              </button>
            )}
            <button
              type="button"
              disabled={displayFindings.length === 0}
              onClick={() => exportFindingsToExcelCsv(displayFindings, project?.code ?? 'OBRAZERO')}
              className="btn-press h-7 inline-flex items-center gap-1.5 px-2.5 rounded-[4px] border border-[#0B1014]/14 bg-white hover:bg-[#EAE8E2] text-[#0B1014] font-medium disabled:opacity-40 mr-1"
            >
              <Download className="w-3.5 h-3.5 text-[#5C6B78]" strokeWidth={1.5} />
              CSV resumen
            </button>
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'discrepancias', label: 'Discrepancias' },
                { id: 'revision', label: 'Revisión' },
                { id: 'conformes', label: 'Conformes' },
              ] as { id: FilterKind; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`h-7 px-2.5 rounded-[4px] font-medium transition-colors ${
                  filter === tab.id
                    ? 'bg-[#0B1014] text-white'
                    : 'text-[#5C6B78] hover:bg-[#EAE8E2] hover:text-[#0B1014]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="bg-white border-b border-[#0B1014]/12 text-[11px] font-mono-tech text-[#5C6B78]">
                <th className="py-2.5 px-5 font-medium">Partida y referencia documental</th>
                <th className="py-2.5 px-3 font-medium text-right">Requerido</th>
                <th className="py-2.5 px-3 font-medium text-right">Presup.</th>
                <th className="py-2.5 px-3 font-medium text-right">Desviación</th>
                <th className="py-2.5 px-3 font-medium text-right">Impacto</th>
                <th className="py-2.5 px-3 font-medium">Estado</th>
                <th className="py-2.5 px-5 font-medium text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0B1014]/8">
              {displayFindings.map((f) => {
                const leftBar =
                  f.category === 'sin_correspondencia_presupuesto' ||
                  f.category === 'unidad_incompatible'
                    ? 'border-l-[3px] border-l-[#DC2626]'
                    : f.category === 'deficit' || f.category === 'exceso'
                      ? 'border-l-[3px] border-l-[#EE690B]'
                      : 'border-l-[3px] border-l-transparent';

                return (
                  <tr
                    key={f.id}
                    onClick={() => setSelectedFinding(f)}
                    className={`${leftBar} hover:bg-[#FAF9F6] cursor-pointer transition-colors`}
                  >
                    <td className="py-3 px-5 max-w-md">
                      <div className="font-medium text-[#0B1014]">{f.title}</div>
                      {f.calculation && (
                        <div className="font-mono-tech text-[11px] text-[#5C6B78] mt-0.5">
                          {f.calculation.formula}
                        </div>
                      )}
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <CategoryBadge category={f.category} />
                        {f.sources.map((s, idx) => (
                          <span key={idx} className="cite-tag">
                            {s.documentRole === 'especificacion' ? 'Esp' : 'Pres'} ·{' '}
                            {s.page ? `p. ${s.page}` : s.row ? `fila ${s.row}` : 'ref'}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono-tech text-xs text-[#2E3E4B] whitespace-nowrap">
                      {formatQuantity(f.quantities?.required)} {f.quantities?.unitRequired ?? ''}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-tech text-xs text-[#2E3E4B] whitespace-nowrap">
                      {formatQuantity(f.quantities?.budgeted)} {f.quantities?.unitBudgeted ?? ''}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-tech text-xs font-medium whitespace-nowrap">
                      {f.quantities?.difference !== undefined ? (
                        <span
                          className={
                            f.quantities.difference > 0
                              ? 'text-[#B45309]'
                              : f.quantities.difference < 0
                                ? 'text-[#2E3E4B]'
                                : 'text-[#5C6B78]'
                          }
                        >
                          {f.quantities.difference > 0 ? '+' : ''}
                          {formatQuantity(f.quantities.difference)}{' '}
                          {f.quantities.unitRequired ?? ''}
                        </span>
                      ) : (
                        <span className="text-[#B91C1C]">Bloqueado</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-tech text-xs font-medium text-[#0B1014] whitespace-nowrap">
                      {f.calculation?.estimatedImpact !== undefined ? (
                        <span>{formatPen(f.calculation.estimatedImpact)}</span>
                      ) : (
                        <span className="text-[#5C6B78] font-normal">N/C</span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <ReviewStatusBadge status={f.status} />
                    </td>
                    <td
                      className="py-3 px-5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedFinding(f)}
                          className="btn-press h-7 px-2.5 rounded-[4px] border border-[#0B1014]/14 bg-white hover:bg-[#EAE8E2] text-xs font-medium text-[#0B1014]"
                        >
                          Evidencia
                        </button>
                        {f.category !== 'conforme' && (
                          <button
                            type="button"
                            onClick={() => setRfiModalFinding(f)}
                            className="btn-press h-7 px-2.5 rounded-[4px] bg-[#0B1014] hover:bg-[#2E3E4B] text-white text-xs font-medium"
                          >
                            RFI
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <ZeroQuickSimulator />
    </div>
  );
}

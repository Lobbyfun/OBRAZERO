import { useApp } from '@/app/AppProvider';
import { CategoryBadge, EngineBadge } from '@/components/ui/Badges';
import { useActiveProjectData } from '@/hooks/useActiveProject';
import { formatDateTime, formatPen } from '@/utils/format';

export function HistoryPage() {
  const { findings, setSelectedFinding } = useApp();
  const { project, projectRuns, projectInspections, projectActions, projectReports } =
    useActiveProjectData();

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-[28px] leading-[1.15] font-medium tracking-[-0.02em] text-[#171717]">
            Historial
          </h1>
          <p className="text-sm text-[#525252]">
            Registro cronológico de auditorías, inspecciones y acciones de {project?.name}
          </p>
        </div>
        <span className="cite-tag">
          Expediente activo · {project?.code ?? 'OBRA'}
        </span>
      </div>

      <section className="surface-card rounded-xl p-6 space-y-4">
        <h2 className="text-[15px] font-medium text-[#171717]">
          Auditorías Zero ({projectRuns.length})
        </h2>
        {projectRuns.length === 0 ? (
          <p className="text-xs text-[#737373]">Sin ejecuciones registradas</p>
        ) : (
          <div className="divide-y divide-[#171717]/8">
            {projectRuns.map((run) => (
              <div
                key={run.id}
                className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <EngineBadge engine={run.engineUsed} />
                    <span className="font-medium text-[#171717]">
                      {run.specDocument.fileName} frente a {run.budgetDocument.fileName}
                    </span>
                  </div>
                  <div className="font-mono-tech text-[#737373] flex flex-wrap gap-4">
                    <span>{formatDateTime(run.createdAt)}</span>
                    <span>Déficits {run.summary.deficits}</span>
                    <span>Incompatibles {run.summary.incompatibleUnits}</span>
                    <span>Conformes {run.summary.matches}</span>
                    <span>Trazabilidad {run.summary.traceablePercent}%</span>
                  </div>
                </div>
                <div className="font-mono-tech font-medium text-[#171717] shrink-0">
                  {formatPen(run.summary.estimatedTotalImpact)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="surface-card rounded-xl p-6 space-y-4">
        <h2 className="text-[15px] font-medium text-[#171717]">
          Inspecciones Obra Shield ({projectInspections.length})
        </h2>
        {projectInspections.length === 0 ? (
          <p className="text-xs text-[#737373]">Sin inspecciones visuales registradas</p>
        ) : (
          <div className="divide-y divide-[#171717]/8">
            {projectInspections.map((insp) => {
              const linked = findings.find((f) => f.id === insp.findingId);
              return (
                <div
                  key={insp.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {insp.photoPreviewUrl && (
                      <img
                        src={insp.photoPreviewUrl}
                        alt={insp.title}
                        className="w-12 h-12 rounded-lg object-cover border border-[#171717]/10 shrink-0"
                      />
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CategoryBadge category={insp.observation.urgencyLevel} />
                        <span className="font-medium text-[#171717] truncate">{insp.title}</span>
                      </div>
                      <div className="font-mono-tech text-[#737373]">
                        {insp.photoName} · {formatDateTime(insp.createdAt)} · {insp.durationMs} ms
                      </div>
                    </div>
                  </div>
                  {linked && (
                    <button
                      type="button"
                      onClick={() => setSelectedFinding(linked)}
                      className="btn-press h-8 px-3 rounded-lg border border-[#171717]/12 bg-white hover:bg-[#F4F4F5] text-[#171717] font-medium shrink-0"
                    >
                      Ver hallazgo
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid md:grid-cols-2 gap-6">
        <section className="surface-card rounded-xl p-6 space-y-3">
          <h2 className="text-[15px] font-medium text-[#171717]">
            RFI y acciones ({projectActions.length})
          </h2>
          {projectActions.length === 0 ? (
            <p className="text-xs text-[#737373]">Sin solicitudes guardadas</p>
          ) : (
            <ul className="divide-y divide-[#171717]/8 text-xs">
              {projectActions.map((act) => (
                <li key={act.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="font-medium text-[#171717]">{act.title}</div>
                  <div className="text-[#737373] mt-0.5">
                    {act.recipient} · {formatDateTime(act.createdAt)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="surface-card rounded-xl p-6 space-y-3">
          <h2 className="text-[15px] font-medium text-[#171717]">
            Cortes de informe ({projectReports.length})
          </h2>
          {projectReports.length === 0 ? (
            <p className="text-xs text-[#737373]">Sin cortes guardados</p>
          ) : (
            <ul className="divide-y divide-[#171717]/8 text-xs">
              {projectReports.map((rep) => (
                <li key={rep.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="font-medium text-[#171717]">{rep.title}</div>
                  <div className="text-[#737373] font-mono-tech mt-0.5">
                    Zero {rep.zeroFindingsCount} · Shield {rep.shieldFindingsCount} ·{' '}
                    {formatPen(rep.estimatedImpactPen)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

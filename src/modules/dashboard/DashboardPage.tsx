import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FileSpreadsheet, ShieldCheck } from 'lucide-react';
import { useApp } from '@/app/AppProvider';
import { CategoryBadge, ReviewStatusBadge } from '@/components/ui/Badges';
import { useWorkbenchEnter } from '@/core/motion/useMotionSystem';
import { useActiveProjectData } from '@/hooks/useActiveProject';
import { formatPen, formatQuantity } from '@/utils/format';

export function DashboardPage() {
  const pageRef = useRef<HTMLDivElement | null>(null);
  const { setSelectedFinding, setRfiModalFinding } = useApp();
  const {
    project,
    projectFindings,
    zeroFindings,
    shieldFindings,
    projectRuns,
    projectInspections,
    pendingCount,
    discrepancyCount,
    estimatedImpact,
  } = useActiveProjectData();

  useWorkbenchEnter(pageRef, [project?.id]);

  const docsCount = projectRuns.length * 2;

  return (
    <div ref={pageRef} className="space-y-8">
      {/* Page Title Row — Quiet, exact context */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-[28px] leading-[1.15] font-medium tracking-[-0.02em] text-[#171717]">
            {project?.name ?? 'Panel general'}
          </h1>
          <p className="text-sm text-[#525252]">
            Control de auditoría documental y prevención visual con evidencia trazable
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/app/shield"
            className="btn-press h-9 inline-flex items-center gap-2 px-3.5 rounded-lg border border-[#171717]/12 bg-white hover:bg-[#F4F4F5] text-[#171717] text-[13px] font-medium"
          >
            <ShieldCheck className="w-4 h-4 text-[#737373]" strokeWidth={1.5} />
            Inspección visual
          </Link>
          <Link
            to="/app/zero"
            className="btn-press h-9 inline-flex items-center gap-2 px-3.5 rounded-lg bg-[#EE690B] hover:bg-[#D45B06] text-white text-[13px] font-medium"
          >
            <FileSpreadsheet className="w-4 h-4 text-white/90" strokeWidth={1.5} />
            Auditar documentos
          </Link>
        </div>
      </div>

      {/* Stat Cards — Numbers only, equal height, consistent padding (20px), tabular figures */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div data-stagger className="surface-card rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="text-[13px] text-[#525252]">Evidencias procesadas</div>
          <div className="text-[28px] leading-none font-medium tabular-nums text-[#171717]">
            {docsCount + projectInspections.length}
          </div>
          <div className="text-xs text-[#737373]">
            {docsCount} documentos · {projectInspections.length} fotografías
          </div>
        </div>

        <div data-stagger className="surface-card rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="text-[13px] text-[#525252]">Hallazgos registrados</div>
          <div className="text-[28px] leading-none font-medium tabular-nums text-[#171717]">
            {projectFindings.length}
          </div>
          <div className="text-xs text-[#737373]">
            {discrepancyCount} alertas Zero · {shieldFindings.length} Shield
          </div>
        </div>

        <div data-stagger className="surface-card rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="text-[13px] text-[#525252]">Pendientes de revisión</div>
          <div className="text-[28px] leading-none font-medium tabular-nums text-[#EE690B]">
            {pendingCount}
          </div>
          <div className="text-xs text-[#737373]">
            de {projectFindings.length} hallazgos totales
          </div>
        </div>

        <div data-stagger className="surface-card rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="text-[13px] text-[#525252]">Impacto estimado</div>
          <div className="text-[28px] leading-none font-medium tabular-nums text-[#171717]">
            {formatPen(estimatedImpact)}
          </div>
          <div className="text-xs text-[#737373]">Referencial según precios cargados</div>
        </div>
      </div>

      {/* Main Content Split — Wide Audit Table (8 cols) + Narrow Prevention List (4 cols) */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 surface-card rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#171717]/8 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-medium text-[#171717]">
                Cruce de partidas · Auditoría Zero
              </h2>
              <p className="text-xs text-[#737373] mt-0.5">
                Selecciona una fila para abrir la página original del documento y la fórmula
              </p>
            </div>
            <Link
              to="/app/zero"
              className="group inline-flex items-center gap-1 text-xs font-medium text-[#EE690B] hover:text-[#83371D]"
            >
              Abrir módulo
              <ArrowRight className="w-3.5 h-3.5 cta-arrow" strokeWidth={1.5} />
            </Link>
          </div>

          {zeroFindings.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#737373]">
              No hay auditorías registradas en esta obra.{' '}
              <Link to="/app/zero" className="text-[#EE690B] font-medium hover:underline">
                Cargar documentos
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-[#171717]/8 bg-[#FAFAFA] text-xs text-[#737373]">
                    <th className="py-2.5 px-5 font-medium">Partida</th>
                    <th className="py-2.5 px-3 font-medium text-right">Requerido</th>
                    <th className="py-2.5 px-3 font-medium text-right">Presup.</th>
                    <th className="py-2.5 px-3 font-medium text-right">Impacto est.</th>
                    <th className="py-2.5 px-3 font-medium">Estado</th>
                    <th className="py-2.5 px-5 font-medium text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#171717]/6">
                  {zeroFindings.map((f) => (
                    <tr
                      key={f.id}
                      onClick={() => setSelectedFinding(f)}
                      className="hover:bg-[#F4F4F5]/70 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-[#171717]">{f.title}</div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <CategoryBadge category={f.category} />
                          {f.sources.map((s, idx) => (
                            <span key={idx} className="cite-tag">
                              {s.documentRole === 'especificacion' ? 'Esp' : 'Pres'} ·{' '}
                              {s.page ? `p. ${s.page}` : s.row ? `fila ${s.row}` : 'ref'}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-tech text-xs text-[#171717] whitespace-nowrap">
                        {formatQuantity(f.quantities?.required)} {f.quantities?.unitRequired ?? ''}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-tech text-xs text-[#171717] whitespace-nowrap">
                        {formatQuantity(f.quantities?.budgeted)} {f.quantities?.unitBudgeted ?? ''}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-tech text-xs font-medium whitespace-nowrap">
                        {f.calculation?.estimatedImpact !== undefined ? (
                          <span className={f.calculation.estimatedImpact > 0 ? 'text-[#171717]' : 'text-[#737373]'}>
                            {formatPen(f.calculation.estimatedImpact)}
                          </span>
                        ) : (
                          <span className="text-[#737373]">Revisión</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <ReviewStatusBadge status={f.status} />
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        {f.category !== 'conforme' ? (
                          <button
                            type="button"
                            onClick={() => setRfiModalFinding(f)}
                            className="btn-press h-7 px-2.5 rounded-md border border-[#171717]/12 bg-white hover:bg-[#F4F4F5] text-xs font-medium text-[#171717] whitespace-nowrap"
                          >
                            Emitir RFI
                          </button>
                        ) : (
                          <span className="text-xs text-[#737373]">Sin alerta</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right Narrow Rail */}
        <div className="lg:col-span-4 space-y-6">
          <section className="surface-card rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-medium text-[#171717]">Inspecciones · Obra Shield</h2>
              <Link to="/app/shield" className="text-xs font-medium text-[#EE690B] hover:underline">
                Nueva foto
              </Link>
            </div>

            {shieldFindings.length === 0 ? (
              <div className="rounded-lg bg-[#FAFAFA] border border-[#171717]/8 p-4 space-y-3">
                <p className="text-xs text-[#525252] leading-relaxed">
                  Aún no hay inspecciones fotográficas registradas para esta obra. Puedes evaluar
                  los tres casos de referencia o subir una foto de campo.
                </p>
                <Link
                  to="/app/shield"
                  className="btn-press h-8 inline-flex items-center px-3 rounded-lg bg-[#171717] hover:bg-[#262626] text-white text-xs font-medium"
                >
                  Abrir Obra Shield
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#171717]/8">
                {shieldFindings.slice(0, 4).map((sf) => (
                  <button
                    key={sf.id}
                    type="button"
                    onClick={() => setSelectedFinding(sf)}
                    className="w-full text-left py-3 first:pt-0 last:pb-0 hover:opacity-80 transition-opacity space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <CategoryBadge category={sf.category} />
                      <ReviewStatusBadge status={sf.status} />
                    </div>
                    <div className="text-[13px] font-medium text-[#171717] line-clamp-2">
                      {sf.title}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="surface-card rounded-xl p-5 space-y-3">
            <h3 className="text-[15px] font-medium text-[#171717]">Límites operativos</h3>
            <ul className="space-y-2 text-xs text-[#525252] leading-relaxed">
              <li>
                Auditoría Zero no aprueba presupuestos ni convierte unidades distintas sin un APU verificado.
              </li>
              <li>
                Obra Shield no diagnostica causas estructurales ni certifica seguridad a partir de una fotografía.
              </li>
            </ul>
            <Link
              to="/app/evidence"
              className="btn-press h-8 w-full inline-flex items-center justify-center rounded-lg border border-[#171717]/12 bg-white hover:bg-[#F4F4F5] text-xs font-medium text-[#171717]"
            >
              Ver centro de evidencias
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Check, Copy, Download, Printer, Save } from 'lucide-react';
import { useApp } from '@/app/AppProvider';
import { CategoryBadge, ReviewStatusBadge } from '@/components/ui/Badges';
import { generateConsolidatedProjectReport } from '@/core/rules/actionGenerator';
import { useActiveProjectData } from '@/hooks/useActiveProject';
import { formatDateTime, formatPen } from '@/utils/format';

export function ReportsPage() {
  const { runtime, addReport } = useApp();
  const {
    project,
    projectFindings,
    zeroFindings,
    shieldFindings,
    projectActions,
    pendingCount,
    estimatedImpact,
  } = useActiveProjectData();

  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const report = useMemo(() => {
    if (!project) return null;
    return generateConsolidatedProjectReport({
      ownerUid: runtime.uid,
      project,
      findings: projectFindings,
    });
  }, [project, projectFindings, runtime.uid]);

  if (!project || !report) {
    return <div className="text-sm text-[#737373]">Selecciona un proyecto para generar el informe</div>;
  }

  async function handleCopyMarkdown() {
    if (!report) return;
    await navigator.clipboard.writeText(report.markdownContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleDownloadMd() {
    if (!report || !project) return;
    const blob = new Blob([report.markdownContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Informe_OBRA_ZERO_${project.code}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleSaveReport() {
    if (!report) return;
    await addReport(report);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 no-print">
        <div className="space-y-1">
          <h1 className="text-[28px] leading-[1.15] font-medium tracking-[-0.02em] text-[#171717]">
            Informes
          </h1>
          <p className="text-sm text-[#525252]">
            Reporte consolidado listo para imprimir, guardar en PDF o adjuntar al expediente
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyMarkdown()}
            className="btn-press h-9 inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#171717]/12 bg-white hover:bg-[#F4F4F5] text-xs font-medium text-[#171717]"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#16A34A]" strokeWidth={1.5} />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#737373]" strokeWidth={1.5} />
            )}
            {copied ? 'Copiado' : 'Copiar texto'}
          </button>
          <button
            type="button"
            onClick={handleDownloadMd}
            className="btn-press h-9 inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#171717]/12 bg-white hover:bg-[#F4F4F5] text-xs font-medium text-[#171717]"
          >
            <Download className="w-3.5 h-3.5 text-[#737373]" strokeWidth={1.5} />
            Descargar informe
          </button>
          <button
            type="button"
            onClick={() => void handleSaveReport()}
            className="btn-press h-9 inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#171717]/12 bg-white hover:bg-[#F4F4F5] text-xs font-medium text-[#171717]"
          >
            <Save className="w-3.5 h-3.5 text-[#737373]" strokeWidth={1.5} />
            {savedNotice ? 'Guardado' : 'Guardar corte'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-press h-9 inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#EE690B] hover:bg-[#D45B06] text-white text-xs font-medium"
          >
            <Printer className="w-3.5 h-3.5" strokeWidth={1.5} />
            Imprimir / PDF
          </button>
        </div>
      </div>

      <article className="surface-card rounded-xl p-8 space-y-8 print-container">
        <div className="border-b border-[#171717]/12 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <img
                src="/images/obra-zero-logo-light.png"
                alt="OBRA ZERO — Construcción segura e inteligente"
                className="h-16 w-auto object-contain"
              />
              <span className="cite-tag">{project.code}</span>
            </div>
            <h2 className="text-2xl font-medium tracking-[-0.02em] text-[#171717]">
              {project.name}
            </h2>
            <p className="text-xs text-[#525252]">
              {project.location} · {project.type} · {formatDateTime(report.generatedAt)}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <div className="text-xs text-[#737373]">Impacto estimado Zero</div>
            <div className="font-mono-tech text-2xl font-medium text-[#171717] mt-0.5">
              {formatPen(estimatedImpact)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="rounded-lg border border-[#171717]/8 p-3.5 space-y-1">
            <div className="text-[#737373]">Hallazgos Zero</div>
            <div className="font-mono-tech font-medium text-xl text-[#171717]">
              {zeroFindings.length}
            </div>
          </div>
          <div className="rounded-lg border border-[#171717]/8 p-3.5 space-y-1">
            <div className="text-[#737373]">Hallazgos Shield</div>
            <div className="font-mono-tech font-medium text-xl text-[#171717]">
              {shieldFindings.length}
            </div>
          </div>
          <div className="rounded-lg border border-[#171717]/8 p-3.5 space-y-1">
            <div className="text-[#737373]">Pendientes</div>
            <div className="font-mono-tech font-medium text-xl text-[#C2410C]">{pendingCount}</div>
          </div>
          <div className="rounded-lg border border-[#171717]/8 p-3.5 space-y-1">
            <div className="text-[#737373]">RFI emitidas</div>
            <div className="font-mono-tech font-medium text-xl text-[#171717]">
              {projectActions.length}
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-[#171717]/8 bg-[#FAFAFA] p-4 text-xs text-[#525252] leading-relaxed">
          Los montos calculados en Auditoría Zero son estimaciones basadas únicamente en los precios
          unitarios cargados y no constituyen ahorro demostrado ni aprobación presupuestal. Obra
          Shield no diagnostica ni certifica seguridad estructural.
        </div>

        <section className="space-y-3">
          <h3 className="text-[15px] font-medium text-[#171717] border-b border-[#171717]/8 pb-2">
            1. Auditoría documental (Auditoría Zero)
          </h3>
          {zeroFindings.length === 0 ? (
            <p className="text-xs text-[#737373]">Sin hallazgos registrados</p>
          ) : (
            <div className="space-y-3">
              {zeroFindings.map((f) => (
                <div key={f.id} className="rounded-lg border border-[#171717]/8 p-4 text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CategoryBadge category={f.category} />
                      <span className="font-medium text-[#171717]">{f.title}</span>
                    </div>
                    <ReviewStatusBadge status={f.status} />
                  </div>
                  <p className="text-[#525252]">{f.evidenceSummary}</p>
                  {f.calculation && (
                    <div className="font-mono-tech text-xs bg-[#FAFAFA] px-3 py-2 rounded border border-[#171717]/8 text-[#171717]">
                      {f.calculation.formula}
                    </div>
                  )}
                  <div className="text-[#737373]">
                    Fuentes:{' '}
                    {f.sources
                      .map((s) => `${s.fileName} (${s.page ? `p. ${s.page}` : s.row ? `fila ${s.row}` : 'ref'})`)
                      .join(' · ')}
                  </div>
                  <div className="text-[#171717]">Acción recomendada: {f.suggestedAction}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <h3 className="text-[15px] font-medium text-[#171717] border-b border-[#171717]/8 pb-2">
            2. Orientación preventiva visual (Obra Shield)
          </h3>
          {shieldFindings.length === 0 ? (
            <p className="text-xs text-[#737373]">Sin inspecciones visuales registradas</p>
          ) : (
            <div className="space-y-3">
              {shieldFindings.map((f) => (
                <div key={f.id} className="rounded-lg border border-[#171717]/8 p-4 text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CategoryBadge category={f.category} />
                      <span className="font-medium text-[#171717]">{f.title}</span>
                    </div>
                    <ReviewStatusBadge status={f.status} />
                  </div>
                  <p className="text-[#525252]">{f.evidenceSummary}</p>
                  <div className="text-[#171717]">Acción recomendada: {f.suggestedAction}</div>
                  <div className="text-[#737373]">{f.limitation}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        {projectActions.length > 0 && (
          <section className="space-y-3">
            <h3 className="text-[15px] font-medium text-[#171717] border-b border-[#171717]/8 pb-2">
              3. Solicitudes de aclaración (RFI) registradas
            </h3>
            <div className="space-y-2">
              {projectActions.map((act) => (
                <div key={act.id} className="rounded-lg border border-[#171717]/8 bg-[#FAFAFA] p-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#171717]">{act.title}</span>
                    <span className="font-mono-tech text-[#737373]">
                      {formatDateTime(act.createdAt)}
                    </span>
                  </div>
                  <div className="text-[#525252]">Destinatario: {act.recipient}</div>
                </div>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
}

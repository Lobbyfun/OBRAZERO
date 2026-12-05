import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { Eye, X } from 'lucide-react';
import { useApp } from '@/app/AppProvider';
import { PdfPageCanvas } from '@/components/PdfPageCanvas';
import { CategoryBadge, ReviewStatusBadge } from '@/components/ui/Badges';
import { prefersReducedMotion } from '@/core/motion/useMotionSystem';
import { isPdfPreviewAvailable } from '@/core/parsers/pdfBufferStore';
import type { ReviewStatus } from '@/types/domain';
import { formatDateTime, formatPen, formatQuantity } from '@/utils/format';

export function EvidenceDrawer() {
  const { selectedFinding, setSelectedFinding, updateFindingStatus, setRfiModalFinding } = useApp();
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [openPdfPreviewIdx, setOpenPdfPreviewIdx] = useState<number | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setNote(selectedFinding?.reviewerNote ?? '');
    setOpenPdfPreviewIdx(null);
  }, [selectedFinding]);

  useEffect(() => {
    if (!selectedFinding || !panelRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        panelRef.current,
        { x: 24, autoAlpha: 0.8 },
        { x: 0, autoAlpha: 1, duration: 0.32, ease: 'power3.out' },
      );
    });
    return () => ctx.revert();
  }, [selectedFinding]);

  if (!selectedFinding) return null;

  const finding = selectedFinding;

  async function handleStatusChange(nextStatus: ReviewStatus) {
    setSaving(true);
    try {
      await updateFindingStatus(finding.id, nextStatus, note);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="evidence-drawer-title"
    >
      <div className="flex-1" onClick={() => setSelectedFinding(null)} />
      <aside
        ref={panelRef}
        className="relative w-full max-w-2xl bg-white h-full overflow-y-auto border-l border-[#0B1014]/14 shadow-[0_8px_30px_rgba(11,16,20,0.18)] flex flex-col"
      >
        <div className="sticky top-0 z-10 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#0B1014]/10 px-6 py-4 flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="cite-tag">
                {finding.module === 'zero' ? 'Auditoría Zero' : 'Obra Shield'}
              </span>
              <CategoryBadge category={finding.category} />
              <ReviewStatusBadge status={finding.status} />
            </div>
            <h2 id="evidence-drawer-title" className="text-base font-medium text-[#171717] leading-snug">
              {finding.title}
            </h2>
            <p className="text-xs text-[#737373] font-mono-tech">
              Registrado el {formatDateTime(finding.createdAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedFinding(null)}
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[#737373] hover:text-[#171717] hover:bg-[#F4F4F5]"
            aria-label="Cerrar panel de evidencia"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1">
          <section className="space-y-2">
            <h3 className="text-xs font-medium text-[#5C6B78]">Síntesis verificable</h3>
            <p className="text-[13px] text-[#0B1014] leading-relaxed bg-[#FAF9F6] border border-[#0B1014]/10 rounded-md p-4">
              {finding.evidenceSummary}
            </p>
          </section>

          {finding.photoPreviewUrl && (
            <section className="space-y-2">
              <h3 className="text-xs font-medium text-[#525252]">Evidencia fotográfica</h3>
              <div className="border border-[#171717]/10 rounded-lg overflow-hidden bg-[#0F0F10]">
                <img
                  src={finding.photoPreviewUrl}
                  alt={finding.title}
                  className="w-full max-h-72 object-contain"
                />
              </div>
            </section>
          )}

          {finding.quantities && (
            <section className="space-y-3">
              <h3 className="text-xs font-medium text-[#525252]">Cantidades y fórmula</h3>
              <div className="grid grid-cols-3 gap-3">
                <div className="border border-[#171717]/8 rounded-lg p-3 bg-white">
                  <div className="text-xs text-[#737373]">Especificación</div>
                  <div className="text-sm font-medium font-mono-tech text-[#171717] mt-1">
                    {formatQuantity(finding.quantities.required)} {finding.quantities.unitRequired ?? ''}
                  </div>
                </div>
                <div className="border border-[#171717]/8 rounded-lg p-3 bg-white">
                  <div className="text-xs text-[#737373]">Presupuesto</div>
                  <div className="text-sm font-medium font-mono-tech text-[#171717] mt-1">
                    {formatQuantity(finding.quantities.budgeted)} {finding.quantities.unitBudgeted ?? ''}
                  </div>
                </div>
                <div className="border border-[#171717]/8 rounded-lg p-3 bg-[#FAFAFA]">
                  <div className="text-xs text-[#737373]">Impacto estimado</div>
                  <div className="text-sm font-medium font-mono-tech text-[#171717] mt-1">
                    {finding.calculation?.estimatedImpact !== undefined
                      ? formatPen(finding.calculation.estimatedImpact)
                      : 'No calculable'}
                  </div>
                </div>
              </div>
              {finding.calculation && (
                <div className="rounded-md drafting-grid-dark text-[#EEF4FA] border border-[#2E3E4B] border-l-[3px] border-l-[#EE690B] px-4 py-3 font-mono-tech text-xs leading-relaxed">
                  <div className="text-[#BBD3EB]/75 text-[11px] mb-1">Cálculo verificado</div>
                  <div>{finding.calculation.formula}</div>
                </div>
              )}
            </section>
          )}

          {/* Original Source Excerpts + Live PDF Page Renderer */}
          <section className="space-y-3">
            <h3 className="text-xs font-medium text-[#525252]">
              Fuentes originales ({finding.sources.length})
            </h3>
            <div className="space-y-3">
              {finding.sources.map((src, idx) => {
                const canRenderPdf =
                  src.fileName.toLowerCase().endsWith('.pdf') &&
                  Boolean(src.page) &&
                  isPdfPreviewAvailable(src.fileName);
                const isPreviewOpen = openPdfPreviewIdx === idx;

                return (
                  <div
                    key={`${src.fileName}-${idx}`}
                    className="border border-[#171717]/10 rounded-lg p-4 bg-white space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#171717]">{src.fileName}</span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="cite-tag">
                          {src.page ? `p. ${src.page}` : src.row ? `fila ${src.row}` : src.documentRole}
                        </span>
                        {canRenderPdf && (
                          <button
                            type="button"
                            onClick={() => setOpenPdfPreviewIdx(isPreviewOpen ? null : idx)}
                            className="btn-press h-6 inline-flex items-center gap-1.5 px-2 rounded-[3px] bg-[#0B1014] hover:bg-[#2E3E4B] text-white text-[11px] font-medium"
                          >
                            <Eye className="w-3 h-3" strokeWidth={1.5} />
                            {isPreviewOpen ? 'Ocultar página' : 'Ver página PDF'}
                          </button>
                        )}
                      </div>
                    </div>

                    <blockquote className="text-xs font-mono-tech text-[#525252] bg-[#FAFAFA] border-l-2 border-[#171717]/25 pl-3 py-2">
                      “{src.excerpt}”
                    </blockquote>

                    {isPreviewOpen && src.page && (
                      <PdfPageCanvas
                        fileName={src.fileName}
                        pageNumber={src.page}
                        highlightTerm={finding.title}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {finding.normativeSources.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-medium text-[#525252]">Referencias normativas</h3>
              <div className="space-y-2">
                {finding.normativeSources.map((norm) => (
                  <div key={norm.id} className="border border-[#171717]/8 rounded-lg p-3 bg-[#FAFAFA] space-y-1">
                    <div className="text-xs font-medium text-[#171717]">{norm.code}</div>
                    <p className="text-xs text-[#525252]">{norm.scopeSummary}</p>
                    <p className="text-xs text-[#737373]">{norm.verificationNote}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-lg border border-[#171717]/8 bg-[#FAFAFA] p-4 space-y-1">
            <div className="text-xs font-medium text-[#171717]">Limitaciones técnicas</div>
            <p className="text-xs text-[#525252] leading-relaxed">{finding.limitation}</p>
          </section>

          <section className="rounded-lg border border-[#171717]/10 bg-white p-4 space-y-3">
            <div className="text-xs font-medium text-[#171717]">Acción sugerida</div>
            <p className="text-xs text-[#525252] leading-relaxed">{finding.suggestedAction}</p>
            <button
              type="button"
              onClick={() => setRfiModalFinding(finding)}
              className="btn-press h-8 inline-flex items-center px-3 rounded-[4px] bg-[#EE690B] hover:bg-[#D45B06] text-white text-xs font-medium"
            >
              {finding.module === 'zero'
                ? 'Generar solicitud de aclaración (RFI)'
                : 'Generar ficha de inspección'}
            </button>
          </section>

          <section className="border-t border-[#171717]/8 pt-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <h3 className="font-medium text-[#171717]">Revisión humana</h3>
              <span className="text-[#737373]">Decisión del responsable</span>
            </div>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="Nota técnica de verificación"
              className="w-full rounded-lg border border-[#171717]/12 px-3 py-2 text-xs text-[#171717]"
            />
            <div className="flex flex-wrap items-center gap-2">
              {(['pendiente', 'revisado', 'descartado'] as ReviewStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  disabled={saving}
                  onClick={() => void handleStatusChange(st)}
                  className={`btn-press h-8 px-3 rounded-lg text-xs font-medium border ${
                    finding.status === st
                      ? 'bg-[#171717] text-white border-[#171717]'
                      : 'bg-white text-[#525252] border-[#171717]/12 hover:bg-[#F4F4F5]'
                  }`}
                >
                  Marcar como {st}
                </button>
              ))}
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}

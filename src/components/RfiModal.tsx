import { useMemo, useState } from 'react';
import { Check, Copy, Download, Save, X } from 'lucide-react';
import { useApp } from '@/app/AppProvider';
import { buildRfiActionForFinding } from '@/core/rules/actionGenerator';

export function RfiModal() {
  const { rfiModalFinding, setRfiModalFinding, activeProject, runtime, addActionItem } = useApp();
  const [recipient, setRecipient] = useState('Jefatura de Oficina Técnica / Supervisión de Obra');
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  const generatedAction = useMemo(() => {
    if (!rfiModalFinding || !activeProject) return null;
    return buildRfiActionForFinding({
      ownerUid: runtime.uid,
      project: activeProject,
      finding: rfiModalFinding,
      recipient,
    });
  }, [rfiModalFinding, activeProject, runtime.uid, recipient]);

  if (!rfiModalFinding || !generatedAction) return null;

  async function handleCopy() {
    if (!generatedAction) return;
    await navigator.clipboard.writeText(generatedAction.body);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleDownloadTxt() {
    if (!generatedAction) return;
    const blob = new Blob([generatedAction.body], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${generatedAction.title.slice(0, 32).replace(/[^a-zA-Z0-9_-]/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleSave() {
    if (!generatedAction) return;
    await addActionItem(generatedAction);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      setRfiModalFinding(null);
    }, 900);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1014]/65 backdrop-blur-[2px] no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rfi-modal-title"
    >
      <div className="w-full max-w-2xl bg-white rounded-xl border border-[#2E3E4B]/20 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 border-b border-[#171717]/10 flex items-center justify-between">
          <div>
            <h2 id="rfi-modal-title" className="text-base font-semibold text-[#0B1014]">
              {rfiModalFinding.module === 'zero'
                ? 'Solicitud de Aclaración Técnica (RFI)'
                : 'Ficha de Solicitud de Inspección Profesional'}
            </h2>
            <p className="text-xs text-[#64748B]">
              Borrador trazable para revisión y envío por el profesional responsable.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRfiModalFinding(null)}
            className="p-1.5 rounded hover:bg-[#F1F5F9] text-[#475569]"
            aria-label="Cerrar modal RFI"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <div>
            <label htmlFor="rfi-recipient" className="block text-xs font-medium text-[#334155] mb-1">
              Destinatario sugerido
            </label>
            <input
              id="rfi-recipient"
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#EE690B]"
            />
          </div>

          <div>
            <div className="text-xs font-medium text-[#334155] mb-1">Contenido trazable generado</div>
            <pre className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs font-mono-tech text-[#0F172A] whitespace-pre-wrap leading-relaxed max-h-[45vh] overflow-y-auto">
              {generatedAction.body}
            </pre>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-medium text-[#0F172A]"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copiado' : 'Copiar texto'}
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-medium text-[#0F172A]"
            >
              <Download className="w-3.5 h-3.5" />
              Descargar .txt
            </button>
          </div>
          <button
            type="button"
            onClick={() => void handleSave()}
            className="btn-press inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-[#EE690B] hover:bg-[#D45B06] text-white text-xs font-medium"
          >
            {saved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            {saved ? 'Guardada en proyecto' : 'Registrar acción en historial'}
          </button>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Compass,
  Pause,
  Play,
  Presentation,
  RotateCcw,
  Timer,
  X,
} from 'lucide-react';
import { useActiveProjectData } from '@/hooks/useActiveProject';

const PITCH_SEGMENTS = [
  { start: 0, end: 45, label: '0:00–0:45 · Portada y problema real', route: '/inicio' },
  { start: 45, end: 120, label: '0:45–2:00 · Obra Shield (foto + seguridad)', route: '/app/shield' },
  { start: 120, end: 195, label: '2:00–3:15 · Auditoría Zero (PDF + cálculo + RFI)', route: '/app/zero' },
  { start: 195, end: 240, label: '3:15–4:00 · Evidencias y trazabilidad', route: '/app/evidence' },
  { start: 240, end: 300, label: '4:00–5:00 · Informe consolidado y cierre', route: '/app/reports' },
];

interface JuryHudModalProps {
  open: boolean;
  onClose: () => void;
}

export function JuryHudModal({ open, onClose }: JuryHudModalProps) {
  const navigate = useNavigate();
  const { projectFindings, zeroFindings, shieldFindings } = useActiveProjectData();

  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSeconds((s) => (s >= 300 ? 300 : s + 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  if (!open) return null;

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  const progressPct = Math.min(100, (seconds / 300) * 100);

  const traceableCount = projectFindings.filter(
    (f) => f.sources.length > 0 && f.sources.every((s) => Boolean(s.fileName && s.excerpt)),
  ).length;
  const traceablePct =
    projectFindings.length > 0 ? Math.round((traceableCount / projectFindings.length) * 100) : 100;

  function jumpTo(route: string) {
    navigate(route);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1014]/70 backdrop-blur-[2px] no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="jury-hud-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-[#2E3E4B] bg-[#0B1014] text-white shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#2E3E4B]/70 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Presentation className="w-5 h-5 text-[#EE690B]" />
            <div>
              <h2 id="jury-hud-title" className="font-display font-bold text-base">
                OBRA ZERO · Guía de presentación
              </h2>
              <p className="text-[11px] text-[#BBD3EB]/75">
                Cronómetro de 5 min, accesos rápidos y resumen de evidencia de la obra activa.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-white/10 text-[#BBD3EB]"
            aria-label="Cerrar guía de presentación"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* 5-Minute Pitch Timer */}
          <div className="rounded-lg border border-[#2E3E4B]/80 bg-[#141D25] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Timer className="w-5 h-5 text-[#EE690B]" />
                <span className="font-mono-tech text-3xl font-bold tracking-tight">
                  {mm}:{ss}
                </span>
                <span className="font-mono-tech text-xs text-[#BBD3EB]/70">/ 05:00</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#EE690B] hover:bg-[#D45B06] text-xs font-semibold"
                >
                  {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {running ? 'Pausar' : 'Iniciar'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setSeconds(0);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#2E3E4B] hover:bg-white/10 text-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reiniciar
                </button>
              </div>
            </div>

            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[#EE690B] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="grid gap-1.5 pt-1">
              {PITCH_SEGMENTS.map((seg) => {
                const active = seconds >= seg.start && seconds < seg.end;
                return (
                  <button
                    key={seg.label}
                    type="button"
                    onClick={() => jumpTo(seg.route)}
                    className={`w-full text-left px-3 py-2 rounded-md border text-xs flex items-center justify-between transition-colors ${
                      active
                        ? 'bg-[#EE690B]/20 border-[#EE690B] text-white font-semibold'
                        : 'bg-white/5 border-[#2E3E4B]/60 text-[#BBD3EB] hover:bg-white/10'
                    }`}
                  >
                    <span>{seg.label}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#FDBA74]">
                      <Compass className="w-3.5 h-3.5" /> Ir
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Summary Metrics */}
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="rounded border border-[#2E3E4B]/70 bg-[#141D25] p-3">
              <div className="text-[11px] text-[#BBD3EB]/75">Trazabilidad real</div>
              <div className="font-mono-tech text-xl font-bold text-[#4ADE80] mt-0.5">
                {traceablePct}%
              </div>
            </div>
            <div className="rounded border border-[#2E3E4B]/70 bg-[#141D25] p-3">
              <div className="text-[11px] text-[#BBD3EB]/75">Hallazgos Zero</div>
              <div className="font-mono-tech text-xl font-bold text-white mt-0.5">
                {zeroFindings.length}
              </div>
            </div>
            <div className="rounded border border-[#2E3E4B]/70 bg-[#141D25] p-3">
              <div className="text-[11px] text-[#BBD3EB]/75">Inspecciones Shield</div>
              <div className="font-mono-tech text-xl font-bold text-[#BBD3EB] mt-0.5">
                {shieldFindings.length}
              </div>
            </div>
          </div>

          <div className="rounded-md bg-white/5 border border-[#2E3E4B]/60 px-3.5 py-2.5 text-xs text-[#BBD3EB] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
            <span>
              <strong>Mensaje clave:</strong> «La tecnología asiste, las reglas verifican y el
              profesional decide.»
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

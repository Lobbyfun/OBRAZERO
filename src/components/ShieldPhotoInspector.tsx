import { useState, type MouseEvent } from 'react';
import { Crosshair, Grid3x3, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';

export interface PhotoAnnotationPin {
  xPct: number;
  yPct: number;
  estimatedWidthMm: string;
}

interface ShieldPhotoInspectorProps {
  photoUrl: string;
  photoName: string;
  pin: PhotoAnnotationPin | null;
  onPinChange: (pin: PhotoAnnotationPin | null) => void;
}

export function ShieldPhotoInspector({
  photoUrl,
  photoName,
  pin,
  onPinChange,
}: ShieldPhotoInspectorProps) {
  const [showGrid, setShowGrid] = useState(true);
  const [zoomed, setZoomed] = useState(false);

  function handleImageClick(e: MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const yPct = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    onPinChange({
      xPct: Math.max(2, Math.min(98, xPct)),
      yPct: Math.max(2, Math.min(98, yPct)),
      estimatedWidthMm: pin?.estimatedWidthMm ?? '',
    });
  }

  return (
    <div className="rounded-lg border border-[#2E3E4B]/30 bg-[#0B1014] overflow-hidden space-y-0">
      {/* Inspector Toolbar */}
      <div className="px-3 py-2 bg-[#141D25] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white">
        <div className="flex items-center gap-1.5 font-mono-tech text-[#BBD3EB] truncate">
          <Crosshair className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{photoName || 'Evidencia de campo'}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-medium transition-colors ${
              showGrid
                ? 'bg-[#EE690B] border-[#EE690B] text-white'
                : 'bg-white/5 border-white/15 text-[#BBD3EB] hover:bg-white/10'
            }`}
          >
            <Grid3x3 className="w-3 h-3" />
            Retícula
          </button>
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-white/15 bg-white/5 hover:bg-white/10 text-[#CBD5E1] text-[10px]"
          >
            {zoomed ? <ZoomOut className="w-3 h-3" /> : <ZoomIn className="w-3 h-3" />}
            {zoomed ? '100%' : '150%'}
          </button>
          {pin && (
            <button
              type="button"
              onClick={() => onPinChange(null)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-white/15 bg-white/5 hover:bg-white/10 text-[#FDBA74] text-[10px]"
            >
              <RotateCcw className="w-3 h-3" />
              Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Interactive Image Frame */}
      <div
        onClick={handleImageClick}
        className="relative overflow-hidden cursor-crosshair select-none bg-[#0B1014]"
        title="Haz clic sobre la señal visible para fijar un punto de referencia técnico"
      >
        <img
          src={photoUrl}
          alt={photoName || 'Fotografía de inspección'}
          className={`w-full h-60 object-cover transition-transform duration-500 ease-out ${
            zoomed ? 'scale-150' : 'scale-100'
          }`}
        />

        {/* Engineering Grid Overlay */}
        {showGrid && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(187, 211, 235, 0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(187, 211, 235, 0.22) 1px, transparent 1px)',
              backgroundSize: '20% 20%',
            }}
          />
        )}

        {/* Placed Technical Reticle Pin */}
        {pin && (
          <div
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
            style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
          >
            <div className="w-8 h-8 rounded-full border-2 border-[#EE690B] bg-[#EE690B]/20 flex items-center justify-center shadow-lg">
              <div className="w-2 h-2 rounded-full bg-[#EE690B]" />
            </div>
            <span className="mt-1 px-1.5 py-0.5 rounded bg-[#0B1014]/90 text-[10px] font-mono-tech text-[#FDBA74] border border-[#EE690B]/60 whitespace-nowrap">
              FOCO X:{pin.xPct}% Y:{pin.yPct}%
              {pin.estimatedWidthMm ? ` · ~${pin.estimatedWidthMm} mm` : ''}
            </span>
          </div>
        )}
      </div>

      {/* Scale / Field Measurement Note */}
      <div className="px-3 py-2 bg-[#141D25] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#BBD3EB]">
        <span>
          {pin
            ? `Punto de interés fijado en X:${pin.xPct}%, Y:${pin.yPct}%.`
            : 'Haz clic sobre la foto para marcar la zona exacta de la fisura o daño.'}
        </span>
        <div className="flex items-center gap-1.5">
          <label htmlFor="shield-width-mm" className="text-[#BBD3EB]/70 text-[10px]">
            Abertura aprox. (mm):
          </label>
          <input
            id="shield-width-mm"
            type="text"
            value={pin?.estimatedWidthMm ?? ''}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) =>
              onPinChange({
                xPct: pin?.xPct ?? 50,
                yPct: pin?.yPct ?? 50,
                estimatedWidthMm: e.target.value,
              })
            }
            placeholder="ej. 2.5"
            className="w-16 rounded bg-[#0B1014] border border-[#2E3E4B] px-1.5 py-0.5 text-[11px] font-mono-tech text-white focus:outline-none focus:border-[#EE690B]"
          />
        </div>
      </div>
    </div>
  );
}

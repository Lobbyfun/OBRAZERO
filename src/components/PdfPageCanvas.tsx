import { useEffect, useRef, useState } from 'react';
import { Loader2, ZoomIn, ZoomOut } from 'lucide-react';
import { resolvePdfBuffer } from '@/core/parsers/pdfBufferStore';

interface PdfPageCanvasProps {
  fileName: string;
  pageNumber: number;
  highlightTerm?: string;
}

export function PdfPageCanvas({ fileName, pageNumber, highlightTerm }: PdfPageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scale, setScale] = useState(1.1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalPages, setTotalPages] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function renderPage() {
      setLoading(true);
      setError(null);
      try {
        const buffer = await resolvePdfBuffer(fileName);
        if (!buffer) {
          if (!cancelled) {
            setError('Vista previa visual disponible para los PDFs cargados en esta sesión y los archivos de prueba A-01.');
          }
          return;
        }

        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          'pdfjs-dist/build/pdf.worker.min.mjs',
          import.meta.url,
        ).toString();

        const pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
        if (cancelled) return;

        setTotalPages(pdf.numPages);
        const safePage = Math.max(1, Math.min(pageNumber, pdf.numPages));
        const page = await pdf.getPage(safePage);
        if (cancelled) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        await page.render({ canvasContext: ctx, viewport }).promise;
      } catch (err) {
        if (!cancelled) {
          setError(
            `No se pudo mostrar la página ${pageNumber}: ${err instanceof Error ? err.message : 'Error al leer el documento'}`,
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void renderPage();
    return () => {
      cancelled = true;
    };
  }, [fileName, pageNumber, scale]);

  return (
    <div className="rounded-lg border border-[#2E3E4B]/30 bg-[#0B1014] overflow-hidden">
      <div className="px-3 py-2 bg-[#141D25] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white">
        <div className="font-mono-tech truncate">
          {fileName} · <span className="text-[#BBD3EB]">Página {pageNumber}{totalPages ? ` / ${totalPages}` : ''}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {highlightTerm && (
            <span className="hidden sm:inline px-1.5 py-0.5 rounded bg-[#EE690B]/20 text-[#FDBA74] font-mono-tech text-[10px]">
              Ref: {highlightTerm.slice(0, 26)}
            </span>
          )}
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.75, Number((s - 0.2).toFixed(2))))}
            className="p-1 rounded bg-white/10 hover:bg-white/20 text-white"
            aria-label="Reducir zoom del PDF"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono-tech w-10 text-center">{Math.round(scale * 100)}%</span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(1.8, Number((s + 0.2).toFixed(2))))}
            className="p-1 rounded bg-white/10 hover:bg-white/20 text-white"
            aria-label="Ampliar zoom del PDF"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="max-h-96 overflow-auto p-3 flex justify-center bg-[#141D25]/60 relative min-h-[180px]">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0B1014]/75 text-xs text-white gap-2 z-10">
            <Loader2 className="w-4 h-4 animate-spin text-[#EE690B]" />
            Cargando página {pageNumber} del documento...
          </div>
        )}
        {error ? (
          <div className="p-4 text-xs text-[#BBD3EB] text-center self-center">{error}</div>
        ) : (
          <canvas ref={canvasRef} className="rounded shadow-lg bg-white max-w-none" />
        )}
      </div>
    </div>
  );
}

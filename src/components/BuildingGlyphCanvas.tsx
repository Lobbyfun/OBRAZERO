import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/core/motion/useMotionSystem';

interface BuildingGlyphCanvasProps {
  imageSrc: string;
  className?: string;
}

interface GlyphCell {
  x: number;
  y: number;
  light: number;
  baseIdx: number;
  seed: number;
  paletteTier: 0 | 1 | 2 | 3; // 0 dim slate, 1 cool grey, 2 electric blue, 3 crisp highlight
  colNorm: number;
  rowNorm: number;
}

// Engineering + code character ramp ordered by visual density (sparse -> dense)
const AEC_CHARS = ' .·:;-+=/*<>[]{}|0125#&%@';

// Official OBRA ZERO palette tiers for skyscraper glyphs (#2E3E4B, #BBD3EB, #EE690B)
const PALETTE_COLORS: Record<0 | 1 | 2 | 3, string> = {
  0: 'rgba(46, 62, 75, 0.62)',    // Steel slate (#2E3E4B)
  1: 'rgba(187, 211, 235, 0.72)', // Blueprint ice (#BBD3EB)
  2: 'rgba(238, 105, 11, 0.94)',  // OBRA ZERO Orange (#EE690B)
  3: 'rgba(255, 237, 213, 0.98)', // Crisp architectural highlight
};

/**
 * Renderiza un edificio real fotografiado que alterna y parpadea de forma orgánica
 * entre fotografía arquitectónica real y glifos de código/ingeniería vivos.
 *
 * Basado en las reglas de rendimiento de `unslop/references/effects.md`:
 * - Lee píxeles una sola vez al cargar la imagen (nunca `getImageData` dentro del loop).
 * - Pre-hornea un atlas de glifos por tono de paleta.
 * - Anima la mutación de caracteres a ~10 fps y el pulso de revelación con pausa offscreen.
 * - Respeta `prefers-reduced-motion: reduce`.
 */
export function BuildingGlyphCanvas({ imageSrc, className = '' }: BuildingGlyphCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const realImgRef = useRef<HTMLImageElement | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const reduceMotion = prefersReducedMotion();
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageSrc;

    let rafId = 0;
    let observer: IntersectionObserver | null = null;
    let resizeTimer: number | undefined;
    let disposed = false;
    let isVisible = true;

    let cells: GlyphCell[] = [];
    let cellSize = 9;
    let atlasCanvas: HTMLCanvasElement | null = null;
    let dpr = 1;
    let logicalW = 0;
    let logicalH = 0;

    function buildAtlas(size: number): HTMLCanvasElement {
      const atlas = document.createElement('canvas');
      atlas.width = size * AEC_CHARS.length;
      atlas.height = size * 4; // 4 palette tiers stacked vertically
      const pen = atlas.getContext('2d');
      if (!pen) return atlas;

      pen.font = `500 ${size + 1}px "IBM Plex Mono", ui-monospace, monospace`;
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';

      ([0, 1, 2, 3] as const).forEach((tier) => {
        pen.fillStyle = PALETTE_COLORS[tier];
        for (let i = 0; i < AEC_CHARS.length; i++) {
          pen.fillText(AEC_CHARS[i], i * size + size / 2, tier * size + size / 2 + 0.5);
        }
      });

      return atlas;
    }

    function sampleImageToCells() {
      if (!container || !canvas || !img.complete || img.naturalWidth === 0) return;

      const rect = container.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      logicalW = Math.floor(rect.width);
      logicalH = Math.floor(rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cellSize = logicalW < 640 ? 8 : 9;

      canvas.width = Math.floor(logicalW * dpr);
      canvas.height = Math.floor(logicalH * dpr);
      canvas.style.width = `${logicalW}px`;
      canvas.style.height = `${logicalH}px`;

      const cols = Math.ceil(logicalW / cellSize);
      const rows = Math.ceil(logicalH / cellSize);

      // Compute object-cover crop aligned to right-bottom so the skyscraper stays prominent
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const boxAspect = cols / rows;

      let drawW = cols;
      let drawH = rows;
      let offsetX = 0;
      let offsetY = 0;

      if (imgAspect > boxAspect) {
        drawH = rows;
        drawW = rows * imgAspect;
        offsetX = cols - drawW; // align right
      } else {
        drawW = cols;
        drawH = cols / imgAspect;
        offsetY = rows - drawH; // align bottom
      }

      const sampler = document.createElement('canvas');
      sampler.width = cols;
      sampler.height = rows;
      const sctx = sampler.getContext('2d', { willReadFrequently: true });
      if (!sctx) return;

      sctx.fillStyle = '#0B1014';
      sctx.fillRect(0, 0, cols, rows);
      sctx.drawImage(img, offsetX, offsetY, drawW, drawH);

      const data = sctx.getImageData(0, 0, cols, rows).data;
      const nextCells: GlyphCell[] = [];

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const idx = (y * cols + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

          // Ignore pitch-dark sky pixels so only the monumental building silhouette renders in glyphs
          if (lum < 0.095) continue;

          // Subtle boost to silhouette contrast for architectural crispness
          const boosted = Math.min(1, Math.pow(lum, 0.85) * 1.15);
          const baseIdx = Math.min(
            AEC_CHARS.length - 1,
            Math.max(1, Math.floor(boosted * (AEC_CHARS.length - 1))),
          );

          let paletteTier: 0 | 1 | 2 | 3 = 0;
          if (boosted > 0.78) paletteTier = 3;
          else if (boosted > 0.48) paletteTier = 2;
          else if (boosted > 0.25) paletteTier = 1;

          nextCells.push({
            x,
            y,
            light: boosted,
            baseIdx,
            seed: Math.random(),
            paletteTier,
            colNorm: x / cols,
            rowNorm: y / rows,
          });
        }
      }

      cells = nextCells;
      atlasCanvas = buildAtlas(cellSize);
    }

    function renderFrame(elapsedMs: number, step: number) {
      if (!canvas || !atlasCanvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, logicalW, logicalH);

      // Breathing phase: alternates cleanly between crisp real building & living ASCII glyphs
      // Cycle ~7.5 seconds: real building fades up, flickers slightly at transition, then yields to glyphs
      const phase = reduceMotion ? 0.35 : (Math.sin((elapsedMs / 7500) * Math.PI * 2 - Math.PI / 2) + 1) / 2;

      // Subtle architectural micro-flicker during the phase transition (like an optical scanlock)
      const transitionEdge = 1 - Math.abs(phase - 0.5) * 2; // peaks at 0.5
      const flickerPulse =
        reduceMotion
          ? 0
          : transitionEdge > 0.55 && Math.sin(step * 3.7) > 0.65
            ? -0.14
            : 0;

      // Update real photograph layer opacity cleanly via direct DOM style (0 React re-renders!)
      if (realImgRef.current) {
        const realOpacity = reduceMotion
          ? 0.42
          : Math.max(0.06, Math.min(0.84, phase * 0.82 + flickerPulse));
        realImgRef.current.style.opacity = realOpacity.toFixed(3);
      }

      // Vertical architectural scan wave gliding gently from bottom to top of the tower
      const scanRow = reduceMotion ? -1 : 1 - ((elapsedMs % 5600) / 5600);
      const glyphLayerAlpha = reduceMotion ? 0.72 : Math.max(0.28, 1.05 - phase * 0.68);

      ctx.globalAlpha = glyphLayerAlpha;

      const maxChar = AEC_CHARS.length - 1;
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];

        // Distance to vertical architectural scan wave
        const distToScan = Math.abs(c.rowNorm - scanRow);
        const onScanBand = distToScan < 0.065;

        // Flickering written-character mutation (subtle, alive, never chaotic)
        const flickWave = Math.sin(c.seed * 731 + step * 0.85);
        const isFlickering = !reduceMotion && (flickWave > 0.84 || onScanBand);

        // Occasional momentary blink-out of sparse cells during transition for organic flicker feel
        if (!reduceMotion && transitionEdge > 0.4 && Math.sin(c.seed * 197 + step * 1.4) > 0.93) {
          continue;
        }

        let charIdx = c.baseIdx;
        if (isFlickering) {
          const offset = Math.floor((Math.sin(c.seed * 419 + step * 1.9) + 1) * 3.2);
          charIdx = Math.min(maxChar, Math.max(1, (c.baseIdx + offset) % maxChar));
        }

        const tier: 0 | 1 | 2 | 3 = onScanBand
          ? c.light > 0.45
            ? 3
            : 2
          : isFlickering && c.paletteTier < 3
            ? ((c.paletteTier + 1) as 1 | 2 | 3)
            : c.paletteTier;

        ctx.drawImage(
          atlasCanvas,
          charIdx * cellSize,
          tier * cellSize,
          cellSize,
          cellSize,
          c.x * cellSize,
          c.y * cellSize,
          cellSize,
          cellSize,
        );
      }

      ctx.globalAlpha = 1;
    }

    const start = () => {
      if (disposed) return;
      setImageLoaded(true);
      sampleImageToCells();

      if (reduceMotion) {
        renderFrame(0, 0);
        return;
      }

      let lastGlyphTick = 0;
      let step = 0;
      const startTime = performance.now();
      const GLYPH_INTERVAL_MS = 95; // ~10.5 fps for crisp legible character flicker

      observer = new IntersectionObserver(
        ([entry]) => {
          isVisible = entry.isIntersecting;
        },
        { threshold: 0.05 },
      );
      observer.observe(container);

      const loop = (now: number) => {
        if (disposed) return;
        rafId = window.requestAnimationFrame(loop);
        if (!isVisible || document.hidden) return;
        if (now - lastGlyphTick < GLYPH_INTERVAL_MS) return;
        lastGlyphTick = now;
        renderFrame(now - startTime, step++);
      };

      rafId = window.requestAnimationFrame(loop);
    };

    if (img.complete && img.naturalWidth > 0) {
      start();
    } else {
      img.onload = start;
    }

    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        sampleImageToCells();
        if (reduceMotion) renderFrame(0, 0);
      }, 150);
    };

    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      observer?.disconnect();
    };
  }, [imageSrc]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`absolute inset-0 overflow-hidden pointer-events-none select-none ${className}`}
    >
      {/* Layer 1: Real High-Rise Building Photograph (smoothly emerges & flickers into glyphs) */}
      <img
        ref={realImgRef}
        src={imageSrc}
        alt=""
        fetchPriority="high"
        className={`absolute inset-0 w-full h-full object-cover object-right-bottom transition-opacity duration-300 ${
          imageLoaded ? 'opacity-40' : 'opacity-0'
        }`}
      />

      {/* Layer 2: Live Flickering Engineering/Code Glyph Matrix tracing the Exact Building */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Seamless dark obsidian (#0B1014) vignette so headline on left & product sheet on bottom stay razor-sharp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(11,16,20,0.96) 0%, rgba(11,16,20,0.80) 38%, rgba(11,16,20,0.18) 68%, rgba(11,16,20,0.12) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-56"
        style={{
          background:
            'linear-gradient(180deg, rgba(11,16,20,0) 0%, rgba(11,16,20,0.84) 72%, #0B1014 100%)',
        }}
      />
    </div>
  );
}

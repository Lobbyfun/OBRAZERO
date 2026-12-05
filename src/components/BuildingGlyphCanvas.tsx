import { useEffect, useRef } from 'react';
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
  paletteTier: 0 | 1 | 2 | 3;
  rowNorm: number;
}

// Engineering + code character ramp ordered by visual density (sparse -> dense)
const AEC_CHARS = ' .·:;-+=/*<>[]{}|0125#&%@';

// Official OBRA ZERO palette tiers for skyscraper glyphs (#2E3E4B, #BBD3EB, #EE690B)
const PALETTE_COLORS: Record<0 | 1 | 2 | 3, string> = {
  0: 'rgba(46, 62, 75, 0.68)',    // Steel slate (#2E3E4B)
  1: 'rgba(187, 211, 235, 0.78)', // Blueprint ice (#BBD3EB)
  2: 'rgba(238, 105, 11, 0.96)',  // OBRA ZERO Orange (#EE690B)
  3: 'rgba(255, 241, 224, 0.98)', // Crisp architectural highlight
};

// Tight crop around the skyscraper inside hero-skyscraper.jpg so its spire sits dead-center
const TOWER_CROP = {
  sx: 0.41,
  sy: 0.03,
  sw: 0.55,
  sh: 0.97,
} as const;

/**
 * Renderiza el rascacielos centrado a escala monumental alternando orgánicamente entre
 * fotografía arquitectónica real, matriz viva de glifos técnicos y barrido LiDAR vertical.
 *
 * Optimizaciones:
 * - Un único `<canvas>` con imagen recortada pre-horneada y atlas de glifos en memoria.
 * - `getImageData` solo al cargar o redimensionar (nunca en el loop de animación).
 * - Contexto 2D cacheado, pausa automática fuera de viewport (`IntersectionObserver`)
 *   o en pestaña inactiva (`document.hidden`), y soporte estricto de `prefers-reduced-motion`.
 */
export function BuildingGlyphCanvas({ imageSrc, className = '' }: BuildingGlyphCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = prefersReducedMotion();
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageSrc;

    let rafId = 0;
    let observer: IntersectionObserver | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let resizeTimer: number | undefined;
    let disposed = false;
    let isVisible = true;

    let cells: GlyphCell[] = [];
    let cellSize = 9;
    let atlasCanvas: HTMLCanvasElement | null = null;
    let towerBgCanvas: HTMLCanvasElement | null = null;
    let dpr = 1;
    let logicalW = 0;
    let logicalH = 0;
    let towerLeft = 0;
    let towerRight = 0;

    function buildAtlas(size: number): HTMLCanvasElement {
      const atlas = document.createElement('canvas');
      atlas.width = size * AEC_CHARS.length;
      atlas.height = size * 4;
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
      cellSize = logicalW < 540 ? 8 : 9;

      canvas.width = Math.floor(logicalW * dpr);
      canvas.height = Math.floor(logicalH * dpr);
      canvas.style.width = `${logicalW}px`;
      canvas.style.height = `${logicalH}px`;

      // Exact tower bounds in source image coordinates
      const srcX = img.naturalWidth * TOWER_CROP.sx;
      const srcY = img.naturalHeight * TOWER_CROP.sy;
      const srcW = img.naturalWidth * TOWER_CROP.sw;
      const srcH = img.naturalHeight * TOWER_CROP.sh;

      // Monumental scale filling full hero height, dead-center horizontally
      const towerAspect = srcW / srcH;
      let drawH = Math.round(logicalH * 1.05);
      let drawW = Math.round(drawH * towerAspect);
      if (drawW > logicalW * 0.96) {
        drawW = Math.round(logicalW * 0.96);
        drawH = Math.round(drawW / towerAspect);
      }
      const destX = Math.round((logicalW - drawW) / 2);
      const destY = Math.round(logicalH - drawH);
      towerLeft = destX;
      towerRight = destX + drawW;

      // Pre-render the real photograph at exact pixel-locked coordinates
      const bg = document.createElement('canvas');
      bg.width = logicalW;
      bg.height = logicalH;
      const bgCtx = bg.getContext('2d');
      if (bgCtx) {
        bgCtx.drawImage(img, srcX, srcY, srcW, srcH, destX, destY, drawW, drawH);
      }
      towerBgCanvas = bg;

      // Sample cells from the exact same centered projection
      const cols = Math.ceil(logicalW / cellSize);
      const rows = Math.ceil(logicalH / cellSize);
      const sampler = document.createElement('canvas');
      sampler.width = cols;
      sampler.height = rows;
      const sctx = sampler.getContext('2d', { willReadFrequently: true });
      if (!sctx) return;

      sctx.fillStyle = '#0B1014';
      sctx.fillRect(0, 0, cols, rows);
      sctx.drawImage(
        img,
        srcX,
        srcY,
        srcW,
        srcH,
        destX / cellSize,
        destY / cellSize,
        drawW / cellSize,
        drawH / cellSize,
      );

      const data = sctx.getImageData(0, 0, cols, rows).data;
      const nextCells: GlyphCell[] = [];

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const idx = (y * cols + x) * 4;
          const lum =
            (0.2126 * data[idx] + 0.7152 * data[idx + 1] + 0.0722 * data[idx + 2]) / 255;

          if (lum < 0.09) continue;

          const boosted = Math.min(1, Math.pow(lum, 0.84) * 1.18);
          const baseIdx = Math.min(
            AEC_CHARS.length - 1,
            Math.max(1, Math.floor(boosted * (AEC_CHARS.length - 1))),
          );

          let paletteTier: 0 | 1 | 2 | 3 = 0;
          if (boosted > 0.78) paletteTier = 3;
          else if (boosted > 0.47) paletteTier = 2;
          else if (boosted > 0.24) paletteTier = 1;

          nextCells.push({
            x,
            y,
            light: boosted,
            baseIdx,
            seed: Math.random(),
            paletteTier,
            rowNorm: y / rows,
          });
        }
      }

      cells = nextCells;
      atlasCanvas = buildAtlas(cellSize);
    }

    function renderFrame(elapsedMs: number, step: number) {
      if (!ctx || !atlasCanvas) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, logicalW, logicalH);

      // Smooth breathing cycle (~7.8s): crisp architectural photograph <-> live structural glyphs
      const phase = reduceMotion
        ? 0.42
        : (Math.sin((elapsedMs / 7800) * Math.PI * 2 - Math.PI / 2) + 1) / 2;

      const transitionEdge = 1 - Math.abs(phase - 0.5) * 2;
      const flickerPulse =
        reduceMotion
          ? 0
          : transitionEdge > 0.55 && Math.sin(step * 3.7) > 0.65
            ? -0.12
            : 0;

      // Layer 1: Pixel-locked real skyscraper photograph
      if (towerBgCanvas) {
        ctx.globalAlpha = reduceMotion
          ? 0.46
          : Math.max(0.12, Math.min(0.86, phase * 0.84 + flickerPulse));
        ctx.drawImage(towerBgCanvas, 0, 0, logicalW, logicalH);
      }

      // Layer 2: Living architectural glyph matrix
      const scanRow = reduceMotion ? -1 : 1 - ((elapsedMs % 6200) / 6200);
      ctx.globalAlpha = reduceMotion ? 0.78 : Math.max(0.32, 1.04 - phase * 0.64);

      const maxChar = AEC_CHARS.length - 1;
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        const onScanBand = Math.abs(c.rowNorm - scanRow) < 0.055;
        const isFlickering =
          !reduceMotion && (Math.sin(c.seed * 731 + step * 0.85) > 0.85 || onScanBand);

        if (!reduceMotion && transitionEdge > 0.42 && Math.sin(c.seed * 197 + step * 1.4) > 0.93) {
          continue;
        }

        let charIdx = c.baseIdx;
        if (isFlickering) {
          const offset = Math.floor((Math.sin(c.seed * 419 + step * 1.9) + 1) * 3.2);
          charIdx = Math.min(maxChar, Math.max(1, (c.baseIdx + offset) % maxChar));
        }

        const tier: 0 | 1 | 2 | 3 = onScanBand
          ? c.light > 0.42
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

      // Layer 3: Precision architectural LiDAR scanline sweeping smoothly up the tower facade
      if (!reduceMotion && scanRow > 0.06 && scanRow < 0.94 && towerRight > towerLeft) {
        const scanY = Math.round(scanRow * logicalH) + 0.5;
        const grad = ctx.createLinearGradient(towerLeft, scanY, towerRight, scanY);
        grad.addColorStop(0, 'rgba(238, 105, 11, 0)');
        grad.addColorStop(0.22, 'rgba(238, 105, 11, 0.24)');
        grad.addColorStop(0.5, 'rgba(255, 226, 194, 0.48)');
        grad.addColorStop(0.78, 'rgba(238, 105, 11, 0.24)');
        grad.addColorStop(1, 'rgba(238, 105, 11, 0)');

        ctx.globalAlpha = 1;
        ctx.fillStyle = grad;
        ctx.fillRect(towerLeft, scanY, towerRight - towerLeft, 1);
      }

      ctx.globalAlpha = 1;
    }

    const start = () => {
      if (disposed) return;
      sampleImageToCells();

      if (reduceMotion) {
        renderFrame(0, 0);
        return;
      }

      let lastGlyphTick = 0;
      let step = 0;
      const startTime = performance.now();
      const GLYPH_INTERVAL_MS = 95; // ~10.5 fps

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

    const scheduleResample = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        sampleImageToCells();
        if (reduceMotion) renderFrame(0, 0);
      }, 140);
    };

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(scheduleResample);
      resizeObserver.observe(container);
    } else {
      window.addEventListener('resize', scheduleResample);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', scheduleResample);
      resizeObserver?.disconnect();
      observer?.disconnect();
    };
  }, [imageSrc]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`absolute inset-0 overflow-hidden pointer-events-none select-none ${className}`}
    >
      {/* Subtle architectural CAD coordinate grid behind the tower */}
      <div className="absolute inset-0 drafting-grid-dark opacity-45" />

      <canvas ref={canvasRef} className="relative block w-full h-full" />

      {/* Center legibility veil: keeps headline razor-sharp while spire & sides glow clearly */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 46% 36% at 50% 36%, rgba(11,16,20,0.68) 0%, rgba(11,16,20,0.18) 64%, rgba(11,16,20,0.52) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 top-0 h-20"
        style={{
          background: 'linear-gradient(180deg, rgba(11,16,20,0.82) 0%, rgba(11,16,20,0) 100%)',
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

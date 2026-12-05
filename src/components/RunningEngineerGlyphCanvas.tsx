import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/core/motion/useMotionSystem';

interface RunningEngineerGlyphCanvasProps {
  progress?: number;
  statusLabel?: string;
  isLoading?: boolean;
  compact?: boolean;
}

interface GlyphCell {
  x: number;
  y: number;
  light: number;
  baseIdx: number;
  seed: number;
  tier: 0 | 1 | 2 | 3;
  rowNorm: number;
}

type FrameKey = 'run1' | 'runMid' | 'run2' | 'deliver';

const FRAME_URLS: Record<FrameKey, string> = {
  run1: '/images/engineer-run-1.jpg',
  runMid: '/images/engineer-run-mid.jpg',
  run2: '/images/engineer-run-2.jpg',
  deliver: '/images/engineer-deliver.jpg',
};

const RUN_CYCLE_ORDER: FrameKey[] = ['run1', 'runMid', 'run2', 'runMid'];

const GREEN_GLYPHS = ' .·:;-+=/*<>[]{}|0125#&%@';

const GREEN_TIERS: Record<0 | 1 | 2 | 3, string> = {
  0: 'rgba(22, 101, 52, 0.48)',
  1: 'rgba(22, 163, 74, 0.80)',
  2: 'rgba(74, 222, 128, 0.95)',
  3: 'rgba(220, 252, 231, 0.99)',
};

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

/**
 * Escena cinematográfica 60fps del ingeniero civil con casco corriendo y entregando planos:
 * - Locomoción física fluida a 60fps: desplazamiento real izquierda -> centro, rebote sinusoidal
 *   de zancada, inclinación aerodinámica, frenado suave y dolly-in al entregar los planos.
 * - Crossfade óptico suave entre 3 poses de carrera (run1 -> runMid -> run2) + entrega frontal (deliver).
 * - Alternancia orgánica foto real <-> glifos de código verde vivos con estelas de velocidad y cota móvil.
 */
export function RunningEngineerGlyphCanvas({
  progress,
  statusLabel = 'Cargando entorno técnico de OBRA ZERO',
  isLoading = false,
  compact = false,
}: RunningEngineerGlyphCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageMoverRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRun1Ref = useRef<HTMLImageElement | null>(null);
  const imgRunMidRef = useRef<HTMLImageElement | null>(null);
  const imgRun2Ref = useRef<HTMLImageElement | null>(null);
  const imgDeliverRef = useRef<HTMLImageElement | null>(null);
  const statusBadgeRef = useRef<HTMLSpanElement | null>(null);
  const distanceRef = useRef<HTMLSpanElement | null>(null);

  const [imagesReady, setImagesReady] = useState(false);

  const propsRef = useRef({ progress, isLoading });
  propsRef.current = { progress, isLoading };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const fxCanvas = fxCanvasRef.current;
    if (!container || !canvas || !fxCanvas) return;

    const reduceMotion = prefersReducedMotion();
    let disposed = false;
    let rafId = 0;
    let resizeTimer: number | undefined;
    let isVisible = true;

    const cellSize = compact ? 7 : 8;
    let dpr = 1;
    let logicalW = 0;
    let logicalH = 0;
    let atlasCanvas: HTMLCanvasElement | null = null;

    const loadedImages: Partial<Record<FrameKey, HTMLImageElement>> = {};
    const sampledCells: Record<FrameKey, GlyphCell[]> = {
      run1: [],
      runMid: [],
      run2: [],
      deliver: [],
    };

    // Speed-streak particles behind running boots
    const streaks = Array.from({ length: 14 }, (_, i) => ({
      yNorm: 0.25 + ((i * 37) % 62) / 100,
      len: 26 + ((i * 19) % 44),
      speed: 0.35 + ((i * 13) % 45) / 100,
      offset: (i * 0.17) % 1,
    }));

    function buildAtlas(size: number): HTMLCanvasElement {
      const atlas = document.createElement('canvas');
      atlas.width = size * GREEN_GLYPHS.length;
      atlas.height = size * 4;
      const pen = atlas.getContext('2d');
      if (!pen) return atlas;

      pen.font = `500 ${size + 1}px "IBM Plex Mono", ui-monospace, monospace`;
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';

      ([0, 1, 2, 3] as const).forEach((tier) => {
        pen.fillStyle = GREEN_TIERS[tier];
        for (let i = 0; i < GREEN_GLYPHS.length; i++) {
          pen.fillText(
            GREEN_GLYPHS[i],
            i * size + size / 2,
            tier * size + size / 2 + 0.5,
          );
        }
      });

      return atlas;
    }

    function sampleSingleImage(img: HTMLImageElement, cols: number, rows: number): GlyphCell[] {
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const boxAspect = cols / rows;

      let drawW = cols;
      let drawH = rows;
      let offsetX = 0;
      let offsetY = 0;

      if (imgAspect > boxAspect) {
        drawW = cols;
        drawH = cols / imgAspect;
        offsetX = 0;
        offsetY = (rows - drawH) * 0.5;
      } else {
        drawH = rows;
        drawW = rows * imgAspect;
        offsetX = (cols - drawW) * 0.5;
        offsetY = 0;
      }

      const sampler = document.createElement('canvas');
      sampler.width = cols;
      sampler.height = rows;
      const sctx = sampler.getContext('2d', { willReadFrequently: true });
      if (!sctx) return [];

      sctx.fillStyle = '#070B09';
      sctx.fillRect(0, 0, cols, rows);
      sctx.drawImage(img, offsetX, offsetY, drawW, drawH);

      const data = sctx.getImageData(0, 0, cols, rows).data;
      const out: GlyphCell[] = [];

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = (y * cols + x) * 4;
          const lum = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
          if (lum < 0.085) continue;

          const boosted = Math.min(1, Math.pow(lum, 0.84) * 1.18);
          const baseIdx = Math.min(
            GREEN_GLYPHS.length - 1,
            Math.max(1, Math.floor(boosted * (GREEN_GLYPHS.length - 1))),
          );

          let tier: 0 | 1 | 2 | 3 = 0;
          if (boosted > 0.76) tier = 3;
          else if (boosted > 0.46) tier = 2;
          else if (boosted > 0.23) tier = 1;

          out.push({
            x,
            y,
            light: boosted,
            baseIdx,
            seed: Math.random(),
            tier,
            rowNorm: y / rows,
          });
        }
      }

      return out;
    }

    function sampleAllFrames() {
      if (!container || !canvas || !fxCanvas) return;
      const rect = container.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;

      logicalW = Math.floor(rect.width);
      logicalH = Math.floor(rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      [canvas, fxCanvas].forEach((c) => {
        c.width = Math.floor(logicalW * dpr);
        c.height = Math.floor(logicalH * dpr);
        c.style.width = `${logicalW}px`;
        c.style.height = `${logicalH}px`;
      });

      const cols = Math.ceil(logicalW / cellSize);
      const rows = Math.ceil(logicalH / cellSize);

      (['run1', 'runMid', 'run2', 'deliver'] as FrameKey[]).forEach((key) => {
        const im = loadedImages[key];
        if (im && im.complete && im.naturalWidth > 0) {
          sampledCells[key] = sampleSingleImage(im, cols, rows);
        }
      });

      atlasCanvas = buildAtlas(cellSize);
    }

    /** 60fps ground parallax survey track + kinetic wind/code speed lines */
    function renderEnvironmentFx(elapsedMs: number, runSpeedFactor: number) {
      if (!fxCanvas) return;
      const ctx = fxCanvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, logicalW, logicalH);

      // 1. Parallax ground elevation datum line
      const groundY = logicalH - 16;
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(16, groundY);
      ctx.lineTo(logicalW - 16, groundY);
      ctx.stroke();

      const tickSpacing = 34;
      const scrollPx = reduceMotion ? 0 : (elapsedMs * 0.22 * runSpeedFactor) % tickSpacing;
      ctx.font = '400 9px "IBM Plex Mono", monospace';
      ctx.fillStyle = 'rgba(74, 222, 128, 0.45)';

      let idx = 0;
      for (let x = logicalW - 22 - scrollPx; x > 18; x -= tickSpacing) {
        const major = idx % 3 === 0;
        ctx.beginPath();
        ctx.moveTo(x, groundY);
        ctx.lineTo(x, groundY + (major ? 7 : 4));
        ctx.stroke();
        idx++;
      }

      // 2. Subtle horizontal kinetic motion streaks ONLY while running
      if (!reduceMotion && runSpeedFactor > 0.08) {
        ctx.save();
        for (const s of streaks) {
          const sx = logicalW - (((elapsedMs * 0.00075 * s.speed * runSpeedFactor + s.offset) % 1) * (logicalW + 120));
          const sy = logicalH * s.yNorm;
          const grad = ctx.createLinearGradient(sx, sy, sx + s.len, sy);
          grad.addColorStop(0, 'rgba(74, 222, 128, 0)');
          grad.addColorStop(0.5, `rgba(74, 222, 128, ${0.24 * runSpeedFactor})`);
          grad.addColorStop(1, 'rgba(74, 222, 128, 0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + s.len, sy);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    function renderGlyphOverlay(activeKey: FrameKey, elapsedMs: number, step: number, glyphOpacity: number, transitionEdge: number) {
      if (!canvas || !atlasCanvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, logicalW, logicalH);

      const cells = sampledCells[activeKey];
      if (!cells || cells.length === 0) return;

      const scanRow = reduceMotion ? -1 : 1 - ((elapsedMs % 4000) / 4000);
      const maxChar = GREEN_GLYPHS.length - 1;

      ctx.globalAlpha = glyphOpacity;
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        const onScanBand = Math.abs(c.rowNorm - scanRow) < 0.075;

        if (!reduceMotion && transitionEdge > 0.4 && Math.sin(c.seed * 211 + step * 1.5) > 0.92) {
          continue;
        }

        const isFlickering = !reduceMotion && (Math.sin(c.seed * 691 + step * 0.95) > 0.78 || onScanBand);
        let charIdx = c.baseIdx;
        if (isFlickering) {
          const offset = Math.floor((Math.sin(c.seed * 389 + step * 1.8) + 1) * 3.4);
          charIdx = Math.min(maxChar, Math.max(1, (c.baseIdx + offset) % maxChar));
        }

        const tier: 0 | 1 | 2 | 3 = onScanBand
          ? c.light > 0.42
            ? 3
            : 2
          : isFlickering && c.tier < 3
            ? ((c.tier + 1) as 1 | 2 | 3)
            : c.tier;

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

    let loadedCount = 0;
    const keys: FrameKey[] = ['run1', 'runMid', 'run2', 'deliver'];

    const startAnimation = () => {
      if (disposed) return;
      setImagesReady(true);
      sampleAllFrames();

      const startTime = performance.now();
      let lastGlyphTick = 0;
      let glyphStep = 0;

      const tick = (now: number) => {
        if (disposed) return;
        if (!reduceMotion) {
          rafId = window.requestAnimationFrame(tick);
        }
        if (!isVisible || document.hidden) return;

        const elapsedMs = now - startTime;
        const { isLoading: loadingNow, progress: pctNow } = propsRef.current;

        // Story timing:
        // Idle 9.2s cycle: 0..5.2s running & traveling left->center, 5.2..5.9s smooth braking crossfade, 5.9..9.2s delivering blueprints
        // Active Loading: 0..68% brisk sprint left->center, 68..100% smooth stop & blueprint delivery!
        let deliverBlend = 0; // 0 = running, 1 = delivering
        let travelProgress = 1; // 0 = left entry, 1 = arrived center
        let stridePhase = 0;

        if (reduceMotion) {
          deliverBlend = 1;
          travelProgress = 1;
        } else if (loadingNow) {
          const pct = (pctNow ?? 0) / 100;
          travelProgress = easeOutCubic(Math.min(1, pct / 0.65));
          deliverBlend = pct < 0.64 ? 0 : Math.min(1, (pct - 0.64) / 0.14);
          stridePhase = elapsedMs / 155;
        } else {
          const storyT = elapsedMs % 9200;
          if (storyT < 5200) {
            travelProgress = easeOutCubic(Math.min(1, storyT / 4400));
            deliverBlend = 0;
            stridePhase = storyT / 185;
          } else if (storyT < 5900) {
            travelProgress = 1;
            deliverBlend = easeOutCubic((storyT - 5200) / 700);
            stridePhase = storyT / 220;
          } else if (storyT < 8700) {
            travelProgress = 1;
            deliverBlend = 1;
          } else {
            // Smooth dissolve back into next run start
            const fadeOut = (storyT - 8700) / 500;
            travelProgress = 1;
            deliverBlend = 1 - fadeOut;
          }
        }

        const runWeight = 1 - deliverBlend;

        // 60fps physical locomotion transform (real horizontal travel + vertical running cadence + lean + delivery push-in!)
        const translateX = -22 * (1 - travelProgress); // glides smoothly from -22% to 0%
        const bounceY = runWeight * Math.sin(stridePhase * Math.PI * 2) * -6.5;
        const leanDeg = runWeight * 2.2;
        const deliveryBreath =
          deliverBlend * (0.04 + Math.sin(elapsedMs / 950) * 0.015);
        const scale = 0.94 + travelProgress * 0.06 + deliveryBreath;

        if (stageMoverRef.current) {
          stageMoverRef.current.style.transform = `translate3d(${translateX.toFixed(2)}%, ${bounceY.toFixed(2)}px, 0) rotate(${leanDeg.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        }

        // Update live telemetry text directly
        if (statusBadgeRef.current) {
          statusBadgeRef.current.textContent =
            deliverBlend > 0.5
              ? 'ING. CIVIL · ENTREGANDO PLANOS'
              : 'ING. CIVIL · CORRIENDO A OBRA';
        }
        if (distanceRef.current) {
          const meters = (travelProgress * 25).toFixed(1);
          distanceRef.current.textContent =
            deliverBlend > 0.5 ? 'COTA +0.00m · LISTO' : `AVANCE +${meters}m`;
        }

        // Real photo <-> Emerald green code breathing wave (just like the Landing skyscraper!)
        let realPhase = reduceMotion
          ? 0.6
          : (Math.sin((elapsedMs / 5600) * Math.PI * 2 - Math.PI / 2) + 1) / 2;

        if (loadingNow && (pctNow ?? 0) >= 82) {
          realPhase = 0.94;
        }

        const transitionEdge = 1 - Math.abs(realPhase - 0.5) * 2;
        const microFlicker =
          !reduceMotion && transitionEdge > 0.52 && Math.sin(glyphStep * 4.1) > 0.65 ? -0.15 : 0;

        const masterRealOpacity = Math.max(0.06, Math.min(0.94, realPhase * 0.92 + microFlicker));
        const glyphOpacity = reduceMotion ? 0.6 : Math.max(0.22, 1.08 - realPhase * 0.78);

        // Smooth optical crossfade weights across the 3 running stride photos
        const cyclePos = ((stridePhase % RUN_CYCLE_ORDER.length) + RUN_CYCLE_ORDER.length) % RUN_CYCLE_ORDER.length;
        const currSlot = Math.floor(cyclePos);
        const nextSlot = (currSlot + 1) % RUN_CYCLE_ORDER.length;
        const blendFrac = cyclePos - currSlot;

        const frameWeights: Record<FrameKey, number> = {
          run1: 0,
          runMid: 0,
          run2: 0,
          deliver: deliverBlend,
        };
        const currKey = RUN_CYCLE_ORDER[currSlot];
        const nextKey = RUN_CYCLE_ORDER[nextSlot];
        frameWeights[currKey] += runWeight * (1 - blendFrac);
        frameWeights[nextKey] += runWeight * blendFrac;

        // Apply smooth opacity per photo layer (60fps silk!)
        const imgRefs: Record<FrameKey, HTMLImageElement | null> = {
          run1: imgRun1Ref.current,
          runMid: imgRunMidRef.current,
          run2: imgRun2Ref.current,
          deliver: imgDeliverRef.current,
        };
        (['run1', 'runMid', 'run2', 'deliver'] as FrameKey[]).forEach((k) => {
          const el = imgRefs[k];
          if (el) {
            el.style.opacity = (frameWeights[k] * masterRealOpacity).toFixed(3);
          }
        });

        // 60fps parallax survey track & motion streaks
        renderEnvironmentFx(elapsedMs, runWeight);

        // ~12fps crisp code-glyph flicker synced to dominant pose
        if (reduceMotion || now - lastGlyphTick >= 82) {
          lastGlyphTick = now;
          const dominantKey: FrameKey =
            deliverBlend > 0.45 ? 'deliver' : blendFrac > 0.5 ? nextKey : currKey;
          renderGlyphOverlay(dominantKey, elapsedMs, glyphStep++, glyphOpacity, transitionEdge);
        }
      };

      if (reduceMotion) {
        tick(startTime);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    keys.forEach((key) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.src = FRAME_URLS[key];
      loadedImages[key] = im;
      const done = () => {
        loadedCount++;
        if (loadedCount === keys.length) startAnimation();
      };
      if (im.complete && im.naturalWidth > 0) done();
      else {
        im.onload = done;
        im.onerror = done;
      }
    });

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.05 },
    );
    observer.observe(container);

    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => sampleAllFrames(), 150);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      observer.disconnect();
    };
  }, [compact]);

  return (
    <div className="w-full space-y-3">
      <div
        ref={containerRef}
        className={`relative w-full ${
          compact ? 'h-56' : 'h-72 sm:h-[340px]'
        } rounded-xl border border-[#22C55E]/25 bg-[#070B09] overflow-hidden select-none`}
      >
        {/* 60fps Environment FX (scrolling ground elevation ticks + kinetic speed streaks) */}
        <canvas ref={fxCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

        {/* 60fps Physically Moving Engineer Stage (mix-blend-lighten melts pitch-dark photo edges seamlessly into #070B09!) */}
        <div
          ref={stageMoverRef}
          className="absolute inset-0 will-change-transform"
        >
          <img
            ref={imgRun1Ref}
            src={FRAME_URLS.run1}
            alt="Ingeniero civil corriendo con planos"
            className={`absolute inset-0 w-full h-full object-contain mix-blend-lighten pointer-events-none ${
              imagesReady ? '' : 'opacity-0'
            }`}
            style={{ opacity: 0 }}
          />
          <img
            ref={imgRunMidRef}
            src={FRAME_URLS.runMid}
            alt="Ingeniero civil en zancada media con planos"
            className="absolute inset-0 w-full h-full object-contain mix-blend-lighten pointer-events-none"
            style={{ opacity: 0 }}
          />
          <img
            ref={imgRun2Ref}
            src={FRAME_URLS.run2}
            alt="Ingeniero civil impulsando zancada"
            className="absolute inset-0 w-full h-full object-contain mix-blend-lighten pointer-events-none"
            style={{ opacity: 0 }}
          />
          <img
            ref={imgDeliverRef}
            src={FRAME_URLS.deliver}
            alt="Ingeniero civil entregando planos de construcción"
            className="absolute inset-0 w-full h-full object-contain mix-blend-lighten pointer-events-none"
            style={{ opacity: 0 }}
          />

          {/* Pixel-locked Emerald-Green Code Glyph Canvas */}
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
        </div>

        {/* Static full-frame emerald unification tint (outside stageMover so no rotated edge ever appears!) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-color opacity-20 bg-[#16A34A]"
        />

        {/* Soft edge vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 88% 88% at 50% 48%, rgba(7,11,9,0) 50%, rgba(7,11,9,0.90) 100%)',
          }}
        />

        {/* Quiet top-left live phase indicator & top-right distance telemetry */}
        <div className="absolute top-3 left-3 flex items-center gap-2 font-mono-tech text-[11px] text-[#86EFAC] bg-[#070B09]/85 border border-[#22C55E]/25 px-2.5 py-1 rounded">
          <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" />
          <span ref={statusBadgeRef}>ING. CIVIL · CORRIENDO A OBRA</span>
        </div>

        <div className="absolute top-3 right-3 font-mono-tech text-[10px] text-[#4ADE80]/80 bg-[#070B09]/80 border border-[#22C55E]/20 px-2 py-1 rounded">
          <span ref={distanceRef}>AVANCE +0.0m</span>
        </div>
      </div>

      {/* Technical Loading Progress Strip */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs font-mono-tech">
          <span className="text-[#86EFAC] truncate">{statusLabel}</span>
          {progress !== undefined && (
            <span className="text-[#4ADE80] tabular-nums shrink-0">{Math.round(progress)}%</span>
          )}
        </div>
        <div className="h-1 w-full rounded-full bg-[#14261C] overflow-hidden">
          <div
            className="h-full bg-[#22C55E] transition-[width] duration-200 ease-out"
            style={{ width: `${progress ?? 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}

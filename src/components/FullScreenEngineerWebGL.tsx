import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { prefersReducedMotion } from '@/core/motion/useMotionSystem';

interface FullScreenEngineerWebGLProps {
  /** Optional custom video URL (blob URL or /videos/engineer-hero.mp4) for true 30fps/60fps real-motion video */
  customVideoUrl?: string | null;
  /** True while login loading is active */
  isLoading?: boolean;
  progress?: number;
  onModeChange?: (mode: 'video' | 'cinema-photo') => void;
  onPhaseChange?: (phase: 'running' | 'delivering') => void;
}

const GREEN_GLYPHS = ' .·:;-+=/*<>[]{}|0125#&%@';

const GREEN_TIERS: Record<0 | 1 | 2 | 3, string> = {
  0: 'rgba(22, 101, 52, 0.45)',
  1: 'rgba(22, 163, 74, 0.78)',
  2: 'rgba(74, 222, 128, 0.94)',
  3: 'rgba(220, 252, 231, 0.98)',
};

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * Custom GLSL Fragment Shader:
 * - True object-cover aspect correction shifted slightly left so the engineer sits cleanly in the open viewport
 * - 2.5D luminance-based optical depth displacement reacting to mouse + subtle cinematic handheld breathing
 * - Volumetric emerald scan-wave reveal & seamless Act 1 (sprint) <-> Act 2 (deliver blueprints) GPU crossfade
 * - Seamless edge vignette into OBRA ZERO Obsidian (#0B1014)
 */
const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uTexA;
  uniform sampler2D uTexB;
  uniform float uTexAspectA;
  uniform float uTexAspectB;
  uniform float uViewAspect;
  uniform float uIsVideo;       // 1 = full-bleed cover video, 0 = full-body studio framing
  uniform float uMix;           // 0 = TexA (run or video), 1 = TexB (deliver)
  uniform float uRealOpacity;   // breathing real-photo visibility (0.08..0.95)
  uniform float uScanY;         // vertical volumetric emerald scan wave (0..1)
  uniform float uZoom;          // slow-motion cinema dolly push-in
  uniform vec2 uPan;            // smooth camera tracking pan (in screen space)
  uniform vec2 uMouse;          // normalized subtle 2.5D parallax (-1..1)
  uniform float uTime;

  vec2 computeSubjectUv(vec2 uv, float texAspect, float viewAspect, float zoom, vec2 pan, float isVideo) {
    float screenCenterX = mix(0.50, 0.42, smoothstep(1.05, 1.45, viewAspect));
    float screenCenterY = mix(0.44, 0.50, isVideo);

    float scaleY;
    float scaleX;
    if (isVideo > 0.5) {
      // Full-bleed cover for external .mp4 video
      if (viewAspect > texAspect) {
        scaleX = zoom;
        scaleY = zoom * (viewAspect / texAspect);
      } else {
        scaleY = zoom;
        scaleX = zoom * (texAspect / viewAspect);
      }
    } else {
      // Full-body studio height framing: keeps white hard hat cleanly below header & boots unobstructed
      scaleY = 0.87 * zoom;
      scaleX = scaleY * (texAspect / viewAspect);
    }

    vec2 centered;
    centered.x = (uv.x - screenCenterX - pan.x) / scaleX;
    centered.y = (uv.y - screenCenterY - pan.y) / scaleY;
    return centered + 0.5;
  }

  vec3 sampleWithDepth(sampler2D tex, vec2 uv, vec2 mouseOffset) {
    vec2 clampedBase = clamp(uv, 0.002, 0.998);
    vec3 base = texture2D(tex, clampedBase).rgb;
    float luma = dot(base, vec3(0.2126, 0.7152, 0.0722));
    float depth = smoothstep(0.06, 0.78, luma);
    vec2 displacedUv = uv + mouseOffset * (depth * 0.015);
    vec2 clamped = clamp(displacedUv, 0.002, 0.998);
    vec3 col = texture2D(tex, clamped).rgb;
    // Soft feathered studio edge mask so dark studio photography merges seamlessly across 100% of any monitor
    float edgeMask =
      smoothstep(0.0, 0.06, displacedUv.x) * smoothstep(1.0, 0.94, displacedUv.x) *
      smoothstep(0.0, 0.03, displacedUv.y) * smoothstep(1.0, 0.97, displacedUv.y);
    return col * edgeMask;
  }

  void main() {
    vec2 uvA = computeSubjectUv(vUv, uTexAspectA, uViewAspect, uZoom, uPan, uIsVideo);
    vec2 uvB = computeSubjectUv(
      vUv,
      uTexAspectB,
      uViewAspect,
      1.0 + (uZoom - 1.0) * 0.65,
      vec2(uPan.x * 0.35, uPan.y * 0.5),
      uIsVideo
    );

    vec3 colA = sampleWithDepth(uTexA, uvA, uMouse);
    vec3 colB = sampleWithDepth(uTexB, uvB, uMouse);
    vec3 photo = mix(colA, colB, uMix);

    // Subtle cinema color grade: cool obsidian shadows + slight emerald air light preserving true skin/white helmet
    float luma = dot(photo, vec3(0.2126, 0.7152, 0.0722));
    vec3 emeraldTint = mix(photo, photo * vec3(0.90, 1.04, 0.93), 0.18);

    // Volumetric emerald optical scan wave
    float scanDist = abs(vUv.y - uScanY);
    float scanBand = exp(-scanDist * 34.0) * smoothstep(0.05, 0.35, luma);
    vec3 scanned = emeraldTint + vec3(0.18, 0.85, 0.45) * scanBand * 0.42;

    // Fade photo smoothly into obsidian #0B1014 according to uRealOpacity
    vec3 bgObsidian = vec3(0.043, 0.063, 0.078);
    vec3 finalCol = mix(bgObsidian, scanned, uRealOpacity * smoothstep(0.015, 0.12, luma + 0.03));

    // Gentle vignette only behind right login panel & top header edge so engineer & blueprints stay bright
    float rightFade = smoothstep(0.60, 0.95, vUv.x) * 0.68;
    float bottomFade = smoothstep(0.06, 0.0, vUv.y) * 0.42;
    float topFade = smoothstep(0.91, 1.0, vUv.y) * 0.42;
    finalCol = mix(finalCol, bgObsidian, clamp(rightFade + bottomFade + topFade, 0.0, 0.86));

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

/**
 * Escena 100% pantalla completa impulsada por Three.js + GLSL Shader + Canvas de glifos verdes:
 * - Soporta video real (.mp4 / .webm en /videos/engineer-hero.mp4 o cargado por el usuario)
 *   para movimiento 100% real a 30/60fps transformado en vivo en código verde.
 * - Sin video externo, ejecuta una secuencia cinematográfica fluida con desplazamiento 2.5D en GPU
 *   (sin saltos raros de piernas) + partículas 3D en profundidad + parpadeo foto real <-> código verde.
 */
export function FullScreenEngineerWebGL({
  customVideoUrl,
  isLoading = false,
  progress,
  onModeChange,
  onPhaseChange,
}: FullScreenEngineerWebGLProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const webglCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const glyphCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const propsRef = useRef({ isLoading, progress, onModeChange, onPhaseChange });
  propsRef.current = { isLoading, progress, onModeChange, onPhaseChange };

  useEffect(() => {
    const container = containerRef.current;
    const glCanvas = webglCanvasRef.current;
    const glyphCanvas = glyphCanvasRef.current;
    if (!container || !glCanvas || !glyphCanvas) return;

    const reduceMotion = prefersReducedMotion();
    let disposed = false;
    let rafId = 0;
    let resizeTimer: number | undefined;
    let videoEl: HTMLVideoElement | null = null;

    // 1. Setup Three.js WebGL Renderer
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: glCanvas,
        antialias: false,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x0b1014, 1);

    // Orthographic full-screen quad scene + perspective 3D ambient particle overlay
    const bgScene = new THREE.Scene();
    const bgCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const ptScene = new THREE.Scene();
    const ptCamera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
    ptCamera.position.z = 12;

    // Subtle 3D floating architectural dust / emerald telemetry sparks
    const particleCount = reduceMotion ? 30 : 120;
    const positions = new Float32Array(particleCount * 3);
    const velocities = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 24;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 10;
      velocities[i] = 0.004 + Math.random() * 0.012;
    }
    const ptGeo = new THREE.BufferGeometry();
    ptGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const ptMat = new THREE.PointsMaterial({
      color: 0x4ade80,
      size: 0.075,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const points = new THREE.Points(ptGeo, ptMat);
    ptScene.add(points);

    // Placeholder 1x1 dark texture until images/video load
    const emptyTex = new THREE.DataTexture(new Uint8Array([11, 16, 20, 255]), 1, 1);
    emptyTex.needsUpdate = true;

    const uniforms = {
      uTexA: { value: emptyTex as THREE.Texture },
      uTexB: { value: emptyTex as THREE.Texture },
      uTexAspectA: { value: 16 / 9 },
      uTexAspectB: { value: 16 / 9 },
      uViewAspect: { value: window.innerWidth / Math.max(1, window.innerHeight) },
      uIsVideo: { value: 0 },
      uMix: { value: 0 },
      uRealOpacity: { value: 0.55 },
      uScanY: { value: 0.5 },
      uZoom: { value: 1.0 },
      uPan: { value: new THREE.Vector2(0, 0) },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uTime: { value: 0 },
    };

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadMat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      depthWrite: false,
      depthTest: false,
    });
    const quadMesh = new THREE.Mesh(quadGeo, quadMat);
    bgScene.add(quadMesh);

    // 2. Setup Synchronized Full-Screen Emerald Green Code Glyph Canvas
    const cellSize = 10;
    const atlas = document.createElement('canvas');
    atlas.width = cellSize * GREEN_GLYPHS.length;
    atlas.height = cellSize * 4;
    const pen = atlas.getContext('2d');
    if (pen) {
      pen.font = `500 ${cellSize + 1}px "IBM Plex Mono", ui-monospace, monospace`;
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      ([0, 1, 2, 3] as const).forEach((tier) => {
        pen.fillStyle = GREEN_TIERS[tier];
        for (let i = 0; i < GREEN_GLYPHS.length; i++) {
          pen.fillText(
            GREEN_GLYPHS[i],
            i * cellSize + cellSize / 2,
            tier * cellSize + cellSize / 2 + 0.5,
          );
        }
      });
    }

    const samplerCanvas = document.createElement('canvas');
    const samplerCtx = samplerCanvas.getContext('2d', { willReadFrequently: true });
    let logicalW = window.innerWidth;
    let logicalH = window.innerHeight;
    let cols = 0;
    let rows = 0;
    let seeds = new Float32Array(0);

    function resize() {
      if (!container || !glyphCanvas) return;
      const rect = container.getBoundingClientRect();
      logicalW = Math.max(320, Math.floor(rect.width));
      logicalH = Math.max(320, Math.floor(rect.height));

      renderer.setSize(logicalW, logicalH, false);
      ptCamera.aspect = logicalW / logicalH;
      ptCamera.updateProjectionMatrix();
      uniforms.uViewAspect.value = logicalW / logicalH;

      glyphCanvas.width = Math.floor(logicalW * dpr);
      glyphCanvas.height = Math.floor(logicalH * dpr);
      glyphCanvas.style.width = `${logicalW}px`;
      glyphCanvas.style.height = `${logicalH}px`;

      cols = Math.ceil(logicalW / cellSize);
      rows = Math.ceil(logicalH / cellSize);
      samplerCanvas.width = cols;
      samplerCanvas.height = rows;

      seeds = new Float32Array(cols * rows);
      for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    }

    resize();

    // Load default photorealistic studio images (Act 1 sprint & Act 2 blueprint delivery)
    const loader = new THREE.TextureLoader();
    let imgElA: HTMLImageElement | null = null;
    let imgElB: HTMLImageElement | null = null;
    let texA: THREE.Texture | null = null;
    let texB: THREE.Texture | null = null;
    let videoTex: THREE.VideoTexture | null = null;
    let isVideoActive = false;

    const loadPhotoTextures = () => {
      loader.load('/images/engineer-run-1.jpg', (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.colorSpace = THREE.SRGBColorSpace;
        texA = tex;
        imgElA = tex.image as HTMLImageElement;
        if (!isVideoActive) {
          uniforms.uTexA.value = tex;
          uniforms.uTexAspectA.value = imgElA.naturalWidth / Math.max(1, imgElA.naturalHeight);
        }
      });

      loader.load('/images/engineer-deliver.jpg', (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.colorSpace = THREE.SRGBColorSpace;
        texB = tex;
        imgElB = tex.image as HTMLImageElement;
        if (!isVideoActive) {
          uniforms.uTexB.value = tex;
          uniforms.uTexAspectB.value = imgElB.naturalWidth / Math.max(1, imgElB.naturalHeight);
        }
      });
    };

    const attachVideoSource = (url: string) => {
      const vid = document.createElement('video');
      vid.src = url;
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.crossOrigin = 'anonymous';
      vid.preload = 'auto';

      vid.onloadeddata = () => {
        if (disposed) return;
        videoEl = vid;
        videoTex = new THREE.VideoTexture(vid);
        videoTex.minFilter = THREE.LinearFilter;
        videoTex.magFilter = THREE.LinearFilter;
        videoTex.colorSpace = THREE.SRGBColorSpace;

        isVideoActive = true;
        uniforms.uIsVideo.value = 1;
        uniforms.uTexA.value = videoTex;
        uniforms.uTexB.value = videoTex;
        const aspect = vid.videoWidth / Math.max(1, vid.videoHeight);
        uniforms.uTexAspectA.value = aspect;
        uniforms.uTexAspectB.value = aspect;
        propsRef.current.onModeChange?.('video');
        void vid.play().catch(() => {});
      };

      vid.onerror = () => {
        if (!disposed) {
          propsRef.current.onModeChange?.('cinema-photo');
        }
      };
    };

    loadPhotoTextures();

    if (customVideoUrl) {
      attachVideoSource(customVideoUrl);
    } else {
      // Auto-detect optional public/videos/engineer-hero.mp4 without throwing console errors if absent
      fetch('/videos/engineer-hero.mp4', { method: 'HEAD' })
        .then((r) => {
          if (!disposed && r.ok && (r.headers.get('content-type') ?? '').includes('video')) {
            attachVideoSource('/videos/engineer-hero.mp4');
          } else {
            propsRef.current.onModeChange?.('cinema-photo');
          }
        })
        .catch(() => {
          propsRef.current.onModeChange?.('cinema-photo');
        });
    }

    // Smooth pointer parallax tracking
    const targetMouse = { x: 0, y: 0 };
    const currentMouse = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      if (reduceMotion) return;
      targetMouse.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetMouse.y = -(e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 140);
    };
    window.addEventListener('resize', onResize);

    // Draw live green glyphs sampled directly from the active Video OR Image (with exact same framing as GLSL!)
    function drawSyncedGlyphs(
      mixVal: number,
      glyphOpacity: number,
      scanY: number,
      zoom: number,
      panX: number,
      panY: number,
      step: number,
    ) {
      if (!glyphCanvas || !samplerCtx || cols === 0 || rows === 0) return;

      const source: CanvasImageSource | null = isVideoActive
        ? videoEl
        : mixVal >= 0.5
          ? imgElB
          : imgElA;
      if (!source) return;

      const srcW = isVideoActive
        ? videoEl?.videoWidth ?? 0
        : (source as HTMLImageElement).naturalWidth;
      const srcH = isVideoActive
        ? videoEl?.videoHeight ?? 0
        : (source as HTMLImageElement).naturalHeight;
      if (srcW < 10 || srcH < 10) return;

      // Match GLSL computeSubjectUv pixel-for-pixel so emerald code glyphs lock cleanly onto hard hat & blueprints
      const viewAspect = logicalW / Math.max(1, logicalH);
      const texAspect = srcW / srcH;
      const smoothW = Math.max(0, Math.min(1, (viewAspect - 1.05) / 0.4));
      const smoothStepW = smoothW * smoothW * (3 - 2 * smoothW);
      const screenCenterX = 0.5 + (0.42 - 0.5) * smoothStepW;
      const screenCenterY = isVideoActive ? 0.5 : 0.44;

      const activeZoom = !isVideoActive && mixVal >= 0.5 ? 1.0 + (zoom - 1.0) * 0.65 : zoom;
      const activePanX = !isVideoActive && mixVal >= 0.5 ? panX * 0.35 : panX;
      const activePanY = !isVideoActive && mixVal >= 0.5 ? panY * 0.5 : panY;

      let drawW: number;
      let drawH: number;
      if (isVideoActive) {
        if (viewAspect > texAspect) {
          drawW = cols * activeZoom;
          drawH = drawW / texAspect;
        } else {
          drawH = rows * activeZoom;
          drawW = drawH * texAspect;
        }
      } else {
        drawH = rows * 0.87 * activeZoom;
        drawW = drawH * texAspect;
      }

      const cx = (screenCenterX + activePanX) * cols;
      const cy = (1 - (screenCenterY + activePanY)) * rows;
      const ox = cx - drawW * 0.5;
      const oy = cy - drawH * 0.5;

      samplerCtx.fillStyle = '#0B1014';
      samplerCtx.fillRect(0, 0, cols, rows);
      samplerCtx.drawImage(source, ox, oy, drawW, drawH);

      const pixels = samplerCtx.getImageData(0, 0, cols, rows).data;
      const gctx = glyphCanvas.getContext('2d');
      if (!gctx) return;

      gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gctx.clearRect(0, 0, logicalW, logicalH);
      gctx.globalAlpha = glyphOpacity;

      const maxChar = GREEN_GLYPHS.length - 1;
      for (let y = 0; y < rows; y++) {
        // Skip right area behind the form softly
        const rowNorm = 1 - y / rows;
        const onScan = Math.abs(rowNorm - scanY) < 0.065;

        for (let x = 0; x < cols; x++) {
          const xNorm = x / cols;
          if (xNorm > 0.78) continue;

          const idx = (y * cols + x) * 4;
          const lum = (0.2126 * pixels[idx] + 0.7152 * pixels[idx + 1] + 0.0722 * pixels[idx + 2]) / 255;
          if (lum < 0.09) continue;

          const seed = seeds[y * cols + x];
          const flick = !reduceMotion && (Math.sin(seed * 733 + step * 0.9) > 0.8 || onScan);

          const boosted = Math.min(1, Math.pow(lum, 0.85) * 1.18);
          let charIdx = Math.min(maxChar, Math.max(1, Math.floor(boosted * maxChar)));
          if (flick) {
            const off = Math.floor((Math.sin(seed * 397 + step * 1.8) + 1) * 3.1);
            charIdx = Math.min(maxChar, Math.max(1, (charIdx + off) % maxChar));
          }

          let tier: 0 | 1 | 2 | 3 = 0;
          if (onScan) tier = boosted > 0.4 ? 3 : 2;
          else if (boosted > 0.76) tier = 3;
          else if (boosted > 0.45) tier = 2;
          else if (boosted > 0.22) tier = 1;

          // Fade gracefully on right edge behind sign-in card
          if (xNorm > 0.62) {
            gctx.globalAlpha = glyphOpacity * Math.max(0.12, 1 - (xNorm - 0.62) / 0.22);
          } else {
            gctx.globalAlpha = glyphOpacity;
          }

          gctx.drawImage(
            atlas,
            charIdx * cellSize,
            tier * cellSize,
            cellSize,
            cellSize,
            x * cellSize,
            y * cellSize,
            cellSize,
            cellSize,
          );
        }
      }
      gctx.globalAlpha = 1;
    }

    const startTime = performance.now();
    let lastGlyphTick = 0;
    let glyphStep = 0;
    let lastReportedPhase: 'running' | 'delivering' | null = null;

    const animate = (now: number) => {
      if (disposed) return;
      if (!reduceMotion) {
        rafId = window.requestAnimationFrame(animate);
      }
      if (document.hidden) return;

      const elapsedMs = now - startTime;
      const elapsedSec = elapsedMs / 1000;
      const { isLoading: loadingNow, progress: pctNow } = propsRef.current;

      // Smooth pointer parallax easing
      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.05;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.05;
      uniforms.uMouse.value.set(currentMouse.x, currentMouse.y);
      uniforms.uTime.value = elapsedSec;

      // Cinematic 2-Act Director Curve (ZERO jarring leg flipbook!)
      // Act 1 (0..6.2s): Slow-motion cinematic camera glide on running engineer
      // Dissolve (6.2..7.4s): Smooth emerald code-wave dissolve into blueprint delivery
      // Act 2 (7.4..13.6s): Real engineer facing forward delivering rolled blueprints
      let mixVal = 0;
      let zoom = 1.0;
      let panX = 0;
      let panY = 0;

      if (isVideoActive) {
        mixVal = 0;
        zoom = 1.02;
      } else if (reduceMotion) {
        mixVal = 1;
        zoom = 1.0;
      } else if (loadingNow) {
        const pct = (pctNow ?? 0) / 100;
        mixVal = pct < 0.55 ? 0 : Math.min(1, (pct - 0.55) / 0.22);
        zoom = 1.0 + pct * 0.06;
        panX = (1 - mixVal) * (-0.04 + pct * 0.08);
      } else {
        const loopT = elapsedMs % 14000;
        if (loopT < 6200) {
          const p = loopT / 6200;
          mixVal = 0;
          zoom = 0.99 + p * 0.06; // smooth cinematic push-in keeping hard hat & boots 100% framed
          panX = -0.045 + p * 0.085; // glides forward in the exact direction the engineer is running (left -> right)
          panY = Math.sin(p * Math.PI * 4) * 0.006;
        } else if (loopT < 7400) {
          const p = (loopT - 6200) / 1200;
          mixVal = p * p * (3 - 2 * p); // smoothstep dissolve through emerald code
          zoom = 1.05 - mixVal * 0.05;
          panX = 0.04 * (1 - mixVal);
        } else if (loopT < 12800) {
          const p = (loopT - 7400) / 5400;
          mixVal = 1;
          zoom = 1.0 + p * 0.05; // subtle welcoming push-in as he extends rolled blueprints
          panX = Math.sin(p * Math.PI) * 0.01;
          panY = Math.sin(p * Math.PI) * 0.005;
        } else {
          const p = (loopT - 12800) / 1200;
          mixVal = 1 - p * p * (3 - 2 * p);
          zoom = 1.05 - (1 - mixVal) * 0.06;
          panX = -0.045 * (1 - mixVal);
        }
      }

      const nextPhase: 'running' | 'delivering' = mixVal > 0.5 ? 'delivering' : 'running';
      if (nextPhase !== lastReportedPhase) {
        lastReportedPhase = nextPhase;
        propsRef.current.onPhaseChange?.(nextPhase);
      }

      // Breathing Real Photo/Video <-> Emerald Green Code Matrix (identical rhythm to Landing skyscraper!)
      // Dips into pure glowing green code right across Act 1 -> Act 2 transition so the cut feels like optical teleportation!
      const transitionDip = 1 - Math.abs(mixVal - 0.5) * 2; // 1 at midpoint dissolve, 0 otherwise
      let realPhase = reduceMotion
        ? 0.72
        : (Math.sin((elapsedMs / 6400) * Math.PI * 2 - Math.PI / 2) + 1) / 2;

      realPhase = Math.max(0.06, realPhase - transitionDip * 0.78);
      if (loadingNow && (pctNow ?? 0) >= 82) {
        realPhase = 0.94;
      }

      const scanY = reduceMotion ? -0.5 : (elapsedMs % 4600) / 4600;
      const glyphOpacity = reduceMotion ? 0.52 : Math.max(0.24, 1.08 - realPhase * 0.8);

      uniforms.uMix.value = mixVal;
      uniforms.uRealOpacity.value = Math.min(0.95, realPhase * 0.94 + 0.05);
      uniforms.uScanY.value = scanY;
      uniforms.uZoom.value = zoom;
      uniforms.uPan.value.set(panX, panY);

      // Update 3D floating emerald dust particles
      if (!reduceMotion) {
        const posAttr = ptGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < particleCount; i++) {
          let y = posAttr.getY(i) + velocities[i];
          if (y > 7) y = -7;
          posAttr.setY(i, y);
        }
        posAttr.needsUpdate = true;
        points.rotation.y = currentMouse.x * 0.06;
        points.rotation.x = currentMouse.y * 0.04;
      }

      // Render WebGL quad + 3D particles
      renderer.autoClear = true;
      renderer.render(bgScene, bgCamera);
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(ptScene, ptCamera);

      // Sync emerald code glyph canvas (~12 fps for crisp legible flickering characters)
      if (reduceMotion || now - lastGlyphTick >= 82) {
        lastGlyphTick = now;
        drawSyncedGlyphs(mixVal, glyphOpacity, scanY, zoom, panX, panY, glyphStep++);
      }
    };

    if (reduceMotion) {
      window.setTimeout(() => animate(performance.now()), 250);
    } else {
      rafId = window.requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);

      if (videoEl) {
        videoEl.pause();
        videoEl.src = '';
      }
      texA?.dispose();
      texB?.dispose();
      videoTex?.dispose();
      emptyTex.dispose();
      quadGeo.dispose();
      quadMat.dispose();
      ptGeo.dispose();
      ptMat.dispose();
      renderer.dispose();
    };
  }, [customVideoUrl]);

  if (webglFailed) {
    return (
      <div className="fixed inset-0 bg-[#0B1014] overflow-hidden pointer-events-none">
        <img
          src="/images/engineer-deliver.jpg"
          alt=""
          className="w-full h-full object-cover opacity-55"
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full bg-[#0B1014] overflow-hidden pointer-events-none select-none z-0"
    >
      <canvas ref={webglCanvasRef} className="absolute inset-0 w-full h-full block" />
      <canvas ref={glyphCanvasRef} className="absolute inset-0 w-full h-full block" />
    </div>
  );
}

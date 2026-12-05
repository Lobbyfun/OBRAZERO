import { useEffect, type RefObject } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Movimiento editorial sobrio con GSAP + Lenis (curva única power3.out).
 * - Una sola entrada limpia al cargar (elevación corta 8-12px, sin efectos de rebote).
 * - Sin parallax ni elementos flotantes que distraigan del contenido técnico.
 * - Respeta prefers-reduced-motion: reduce y limpia todos los recursos al desmontar.
 */
export function useLandingMotion(containerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const reduce = prefersReducedMotion();
    let lenis: Lenis | null = null;
    let rafCallback: ((time: number) => void) | null = null;

    if (!reduce) {
      lenis = new Lenis({
        lerp: 0.09,
        smoothWheel: true,
        wheelMultiplier: 0.95,
      });

      lenis.on('scroll', ScrollTrigger.update);
      rafCallback = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(rafCallback);
      gsap.ticker.lagSmoothing(0);
    }

    const ctx = gsap.context(() => {
      if (reduce) {
        gsap.set('[data-hero-line], [data-hero-fade], [data-hero-frame], [data-reveal], [data-reveal-item]', {
          clearProps: 'all',
          autoAlpha: 1,
        });
        return;
      }

      // Single restrained hero entrance (no multi-directional flying, no blur)
      const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      heroTl
        .fromTo(
          '[data-hero-line]',
          { yPercent: 105, autoAlpha: 0 },
          { yPercent: 0, autoAlpha: 1, duration: 0.55, stagger: 0.08 },
          0.04,
        )
        .fromTo(
          '[data-hero-fade]',
          { y: 10, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.05 },
          0.18,
        )
        .fromTo(
          '[data-hero-frame]',
          { y: 14, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.52 },
          0.22,
        );

      // Clean scroll-triggered reveals (short 10px rise, once)
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.fromTo(
          el,
          { y: 12, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.45,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 86%',
              once: true,
            },
          },
        );
      });

      gsap.utils.toArray<HTMLElement>('[data-reveal-group]').forEach((group) => {
        const items = group.querySelectorAll<HTMLElement>('[data-reveal-item]');
        if (items.length === 0) return;
        gsap.fromTo(
          items,
          { y: 12, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.44,
            ease: 'power3.out',
            stagger: 0.05,
            scrollTrigger: {
              trigger: group,
              start: 'top 84%',
              once: true,
            },
          },
        );
      });
    }, root);

    const refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 160);

    return () => {
      window.clearTimeout(refreshTimer);
      ctx.revert();
      if (rafCallback) gsap.ticker.remove(rafCallback);
      lenis?.destroy();
    };
  }, [containerRef]);
}

/**
 * Entrada breve y disciplinada para pantallas del workbench (/app/*).
 */
export function useWorkbenchEnter(containerRef: RefObject<HTMLElement | null>, deps: unknown[] = []) {
  useEffect(() => {
    const root = containerRef.current;
    if (!root || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const items = root.querySelectorAll<HTMLElement>('[data-stagger]');
      if (items.length > 0) {
        gsap.fromTo(
          items,
          { y: 8, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.34,
            ease: 'power3.out',
            stagger: 0.04,
            clearProps: 'transform,opacity,visibility',
          },
        );
      }
    }, root);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

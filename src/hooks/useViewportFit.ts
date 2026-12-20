import {useEffect} from 'react';

/**
 * PERMANENT MOBILE AUTO-FIT VIEWPORT CONTROLLER (DO NOT REMOVE OR DISABLE)
 *
 * Keeps CSS custom properties synchronized with the true visible screen size
 * across all mobile phones (iOS Safari, Android Chrome, Samsung Internet,
 * older WebViews without `dvh`, in-app browsers, foldables, and standalone PWA):
 *   --app-w    : Live visible viewport width in px
 *   --app-h    : Live visible viewport height in px
 *   --mobile-u : Proportional responsive scale unit in px (`min(w / 100, h / 185)`)
 */
function applyViewportMetrics() {
  if (typeof window === 'undefined') return;

  const vv = window.visualViewport;
  const width = Math.round(
    vv?.width || window.innerWidth || document.documentElement.clientWidth || 390,
  );
  const height = Math.round(
    vv?.height || window.innerHeight || document.documentElement.clientHeight || 844,
  );

  // Use the smaller ratio between width and height so nothing ever overflows
  // either horizontally on narrow phones or vertically on short/landscape screens.
  const unit = Math.min(width / 100, height / 185);
  const clampedUnit = Math.max(2.6, Math.min(unit, 10.5));

  const root = document.documentElement;
  root.style.setProperty('--app-w', `${width}px`);
  root.style.setProperty('--app-h', `${height}px`);
  root.style.setProperty('--mobile-u', `${clampedUnit.toFixed(3)}px`);
}

export function useViewportFit(): void {
  useEffect(() => {
    let rafId: number | null = null;

    const scheduleUpdate = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        applyViewportMetrics();
      });
    };

    applyViewportMetrics();

    window.addEventListener('resize', scheduleUpdate, {passive: true});
    window.addEventListener('orientationchange', scheduleUpdate, {passive: true});
    window.addEventListener('pageshow', scheduleUpdate, {passive: true});

    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', scheduleUpdate, {passive: true});
      vv.addEventListener('scroll', scheduleUpdate, {passive: true});
    }

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('orientationchange', scheduleUpdate);
      window.removeEventListener('pageshow', scheduleUpdate);
      if (vv) {
        vv.removeEventListener('resize', scheduleUpdate);
        vv.removeEventListener('scroll', scheduleUpdate);
      }
    };
  }, []);
}

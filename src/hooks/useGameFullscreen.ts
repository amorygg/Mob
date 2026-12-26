import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Shared Fullscreen mode hook for all 3D gameplay viewports.
 * Cleanly triggers window resize on enter/exit so Three.js WebGLRenderer & camera
 * instantly adapt to full monitor resolution without stretching or layout jumps.
 */
export function useGameFullscreen() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => {
      const el = viewportRef.current;
      const active = Boolean(el && document.fullscreenElement === el);
      setIsFullscreen(active);
      // Fire resize immediately + on next animation frame so WebGL matches fullscreen size
      window.dispatchEvent(new Event('resize'));
      requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    };

    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement === el) {
        document.exitFullscreen?.().catch(() => {});
      } else {
        el.requestFullscreen?.().catch(() => {});
      }
    } catch {
      // Ignore if browser restricts fullscreen
    }
  }, []);

  return { viewportRef, isFullscreen, toggleFullscreen };
}

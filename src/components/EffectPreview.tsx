import React, { useEffect, useRef, useState } from 'react';
import { drawKeyboard } from '../lib/canvasRenderer';
import { frameForEffect, type EffectConfig } from '../lib/effects';
import { VIEW } from '../lib/keyboardGeometry';
import { useKeyboardVariant } from '../lib/keyboardVariant';

interface EffectPreviewProps {
  effectId: number;
  config?: Partial<EffectConfig>;
  className?: string;
}

/** Small animated approximation of one firmware effect. */
export const EffectPreview: React.FC<EffectPreviewProps> = ({
  effectId,
  config,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visible, setVisible] = useState(true);
  const variant = useKeyboardVariant();
  const brightness = config?.brightness ?? 4;
  const speed = config?.speed ?? 2;
  const colorful = config?.colorful ?? true;
  const staticColor = config?.staticColor ?? '#00e5ff';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const intersection = new IntersectionObserver(
      (entries) => setVisible(entries.some((entry) => entry.isIntersecting)),
      { rootMargin: '80px' },
    );
    intersection.observe(canvas);
    return () => intersection.disconnect();
  }, []);

  const latest = useRef({ visible, variant });
  latest.current = { visible, variant };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let frame = 0;
    let last = 0;
    const start = performance.now();
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const render = (now: number) => {
      frame = requestAnimationFrame(render);
      if (!latest.current.visible) return;
      if (!reduced && now - last < 1000 / 12) return;
      last = now;

      const t = reduced ? 0 : (now - start) / 1000;
      const effectConfig: EffectConfig = {
        effectId,
        brightness,
        speed,
        colorful,
        staticColor,
      };
      // Reactive effects need a press to show anything; the thumbnail
      // simulates one travelling press so the tile is not permanently dim.
      const simulated = new Set<number>();
      if (effectId === 7 || effectId === 12) {
        const keys = [9, 15, 21, 27, 33, 39, 45, 51];
        simulated.add(keys[Math.floor((t * 1.2) % keys.length)]);
      }
      drawKeyboard(canvas, frameForEffect(effectConfig, t, simulated), {
        showLabels: false,
        glow: false,
        dim: 1,
        appearance: 'lighting',
        variant: latest.current.variant,
      });
    };

    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [effectId, brightness, speed, colorful, staticColor, variant]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ aspectRatio: `${VIEW.w} / ${VIEW.h}` }}
      aria-hidden="true"
    />
  );
};

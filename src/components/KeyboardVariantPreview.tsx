import React, { useEffect, useRef } from 'react';
import { drawKeyboard } from '../lib/canvasRenderer';
import { VIEW } from '../lib/keyboardGeometry';
import type { KeyboardVariant } from '../lib/keyboardVariant';

interface KeyboardVariantPreviewProps {
  variant: KeyboardVariant;
}

/** Static mini render of one retail colourway, used by the Settings picker. */
export const KeyboardVariantPreview: React.FC<KeyboardVariantPreviewProps> = ({
  variant,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      drawKeyboard(canvas, {}, {
        showLabels: false,
        glow: false,
        appearance: 'product',
        variant,
      });
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      style={{ aspectRatio: `${VIEW.w} / ${VIEW.h}` }}
      aria-hidden="true"
    />
  );
};

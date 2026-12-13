import React, { useEffect, useMemo, useRef, useState } from 'react';
import { rgbService } from '../services/rgbService';
import { inputManager } from '../services/inputManager';
import type { KeyRecord, RgbConfigState } from '../types/hid';
import { drawKeyboard, keyAtPoint } from '../lib/canvasRenderer';
import {
  frameForEffect,
  frameFromHexMap,
  type EffectConfig,
  type Rgb,
} from '../lib/effects';
import { VIEW } from '../lib/keyboardGeometry';
import { useKeyboardVariant } from '../lib/keyboardVariant';

interface KeyboardCanvasProps {
  selectedMatrixIdx?: number | null;
  onSelectKey?: (matrixIdx: number) => void;
  onPaintKey?: (matrixIdx: number) => void;
  records?: Map<number, KeyRecord>;
  layer?: 0 | 1;
  showLabels?: boolean;
  glow?: boolean;
  effectOverride?: EffectConfig | null;
  dim?: number;
  className?: string;
  /** Paint only: keep the last applied per-key colours visible. */
  paintMode?: boolean;
  /** Animate the live LED effect. Off by default so the board is static. */
  animate?: boolean;
  /** Product colourway or live LED colours. */
  appearance?: 'product' | 'lighting';
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const KeyboardCanvas: React.FC<KeyboardCanvasProps> = ({
  selectedMatrixIdx = null,
  onSelectKey,
  onPaintKey,
  records,
  layer = 0,
  showLabels = true,
  glow = true,
  effectOverride = null,
  dim = 1,
  className = '',
  paintMode = false,
  animate = false,
  appearance = 'product',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rgbState, setRgbState] = useState<RgbConfigState>(rgbService.getState());
  const [pressed, setPressed] = useState<Set<number>>(new Set());
  const variant = useKeyboardVariant();

  useEffect(() => {
    const unsubscribeRgb = rgbService.subscribe(setRgbState);
    const unsubscribeInput = inputManager.subscribe((keys) => {
      setPressed(new Set(keys));
    });
    return () => {
      unsubscribeRgb();
      unsubscribeInput();
    };
  }, []);

  const modified = useMemo(() => {
    const set = new Set<number>();
    records?.forEach((record) => {
      if (record.bytes.some((byte, index) => byte !== record.originalBytes[index])) {
        set.add(record.matrixIdx);
      }
    });
    return set;
  }, [records]);

  const latest = useRef({
    rgbState,
    pressed,
    selectedMatrixIdx,
    modified,
    effectOverride,
    dim,
    paintMode,
    animate,
    appearance,
    showLabels,
    glow,
    variant,
  });
  latest.current = {
    rgbState,
    pressed,
    selectedMatrixIdx,
    modified,
    effectOverride,
    dim,
    paintMode,
    animate,
    appearance,
    showLabels,
    glow,
    variant,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = (now: number) => {
      const current = latest.current;
      const t = now / 1000;
      let colors: Record<number, Rgb>;
      let drawAppearance = current.appearance;

      if (current.paintMode) {
        colors = frameFromHexMap(current.rgbState.perKeyColors, current.dim);
        drawAppearance = 'product';
      } else if (current.effectOverride) {
        colors = frameForEffect(current.effectOverride, t, current.pressed, {
          dim: current.dim,
        });
        drawAppearance = 'lighting';
      } else if (current.rgbState.activeSoftwareAnim) {
        colors = frameFromHexMap(current.rgbState.perKeyColors, current.dim);
        drawAppearance = 'lighting';
      } else if (current.rgbState.customMode) {
        colors = frameFromHexMap(current.rgbState.perKeyColors, current.dim);
        drawAppearance = 'lighting';
      } else if (current.appearance === 'lighting') {
        colors = frameForEffect(current.rgbState, t, current.pressed, {
          dim: current.dim,
        });
      } else {
        colors = {};
      }

      drawKeyboard(canvas, colors, {
        showLabels: current.showLabels,
        glow: current.glow,
        selected: current.selectedMatrixIdx,
        pressed: current.pressed,
        modified: current.modified,
        fnKey: layer === 1 ? 53 : undefined,
        dim: current.dim,
        appearance: drawAppearance,
        variant: current.variant,
      });
    };

    const reduced = prefersReducedMotion();
    let frame = 0;
    let last = 0;
    const start = performance.now();

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (!reduced && now - last < 1000 / 30) return;
      last = now;
      draw(now - start);
    };

    if (animate && !reduced) {
      frame = requestAnimationFrame(loop);
    } else {
      draw(0);
    }

    const observer = new ResizeObserver(() => draw(0));
    observer.observe(canvas);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [animate, layer]);

  // Static boards still need to repaint when selection, presses or paint change.
  useEffect(() => {
    if (animate && !prefersReducedMotion()) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const current = latest.current;
    let colors: Record<number, Rgb> = {};
    let drawAppearance = current.appearance;

    if (paintMode) {
      colors = frameFromHexMap(rgbState.perKeyColors, dim);
      drawAppearance = 'product';
    } else if (appearance === 'lighting' && rgbState.activeSoftwareAnim) {
      colors = frameFromHexMap(rgbState.perKeyColors, dim);
    } else if (appearance === 'lighting') {
      colors = frameForEffect(rgbState, 0, pressed, { dim });
    }

    drawKeyboard(canvas, colors, {
      showLabels,
      glow,
      selected: selectedMatrixIdx,
      pressed,
      modified,
      fnKey: layer === 1 ? 53 : undefined,
      dim,
      appearance: drawAppearance,
      variant,
    });
  }, [
    animate,
    paintMode,
    rgbState,
    pressed,
    selectedMatrixIdx,
    modified,
    showLabels,
    glow,
    layer,
    dim,
    appearance,
    variant,
  ]);

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (event.button !== 0) return;
    if (!onSelectKey && !onPaintKey) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const matrixIdx = keyAtPoint(canvas, event.clientX, event.clientY);
    if (matrixIdx === null) return;
    if (onPaintKey) {
      onPaintKey(matrixIdx);
    } else if (onSelectKey) {
      onSelectKey(matrixIdx);
    }
  };

  const interactive = Boolean(onSelectKey || onPaintKey);

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      className={`${interactive ? 'cursor-crosshair' : ''} ${className}`}
      style={{ aspectRatio: `${VIEW.w} / ${VIEW.h}` }}
      aria-label="AULA F75 keyboard visualiser"
    />
  );
};

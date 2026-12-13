import { AULA_RGB_EFFECTS } from '../types/hid';
import { KEY_POSITIONS } from './keyboardGeometry';

export type Rgb = [number, number, number];

export interface EffectConfig {
  effectId: number;
  /** 1..4 hardware brightness level */
  brightness: number;
  /** 0..4 hardware speed level */
  speed: number;
  colorful: boolean;
  staticColor: string;
}

export const EFFECT_BY_ID = Object.fromEntries(
  AULA_RGB_EFFECTS.map((effect) => [effect.id, effect]),
);

export const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

export function hexToRgb(hex: string): Rgb {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return [0, 0, 0];
  const value = parseInt(match[1], 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** HSV (h in turns, s/v 0..1) to 0..255 RGB. */
export function hsv(hue: number, saturation = 1, value = 1): Rgb {
  const h = ((hue % 1) + 1) % 1;
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = value * (1 - saturation);
  const q = value * (1 - f * saturation);
  const t = value * (1 - (1 - f) * saturation);
  let r = 0;
  let g = 0;
  let b = 0;
  switch (i % 6) {
    case 0:
      r = value;
      g = t;
      b = p;
      break;
    case 1:
      r = q;
      g = value;
      b = p;
      break;
    case 2:
      r = p;
      g = value;
      b = t;
      break;
    case 3:
      r = p;
      g = q;
      b = value;
      break;
    case 4:
      r = t;
      g = p;
      b = value;
      break;
    default:
      r = value;
      g = p;
      b = q;
      break;
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

/** Deterministic integer hash so each key twinkles independently but stably. */
function rand(seed: number, salt = 0): number {
  let x = (seed + 1) * 374761393 + (salt + 1) * 668265263;
  x = (x ^ (x >> 13)) * 1274126177;
  x ^= x >> 16;
  return (x >>> 0) / 4294967295;
}

const brightnessScale = (level: number) => 0.18 + 0.82 * ((Math.max(1, Math.min(4, level)) - 1) / 3);
const speedScale = (level: number) => 0.3 + 0.25 * Math.max(0, Math.min(4, level));

const scale = (rgb: Rgb, factor: number): Rgb => [
  Math.round(rgb[0] * factor),
  Math.round(rgb[1] * factor),
  Math.round(rgb[2] * factor),
];

/**
 * Approximate preview of the F75 firmware effect. The keyboard renders these
 * on its own MCU and cannot report its current frame, so this is a visual
 * approximation of the effect family — not a mirror of device state.
 */
export function frameForEffect(
  config: EffectConfig,
  t: number,
  pressed: Set<number> = new Set(),
  options: { dim?: number } = {},
): Record<number, Rgb> {
  const effect = EFFECT_BY_ID[config.effectId];
  const hasColor = effect ? effect.hasColor : true;
  const colorful = !hasColor || config.colorful;
  const hueBase = t * 0.05;
  const sp = speedScale(config.speed);
  const bscale = brightnessScale(config.brightness) * (options.dim ?? 1);
  const staticRgb = hexToRgb(config.staticColor);
  // The "Static Color" firmware effect is always a single colour.
  const forceStatic = config.effectId === 1;
  const out: Record<number, Rgb> = {};

  for (const [key, pos] of Object.entries(KEY_POSITIONS)) {
    const idx = Number(key);
    const { u, v, row } = pos;
    let intensity = 0;
    let hue = 0;

    switch (config.effectId) {
      case 0:
        intensity = 0;
        break;

      case 1:
        intensity = 1;
        hue = hueBase;
        break;

      case 2: {
        const breathe = 0.5 - 0.5 * Math.cos(2 * Math.PI * t * sp * 0.45);
        intensity = 0.12 + 0.88 * breathe;
        hue = colorful ? hueBase + row * 0.04 : 0;
        break;
      }

      case 3:
        intensity = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(2 * Math.PI * (u * 1.4 - t * sp * 0.35)));
        hue = u * 0.85 + t * 0.04;
        break;

      case 4:
        intensity = 0.9;
        hue = t * sp * 0.12 + u * 0.12;
        break;

      case 5: {
        const drop = Math.pow(Math.max(0, Math.sin(2 * Math.PI * (t * sp * 0.35 + rand(idx)))), 10);
        intensity = 0.05 + drop;
        hue = u * 0.7 + t * 0.02;
        break;
      }

      case 7: {
        // Reactive ripple: only real key presses light up.
        const isPressed = pressed.has(idx);
        intensity = isPressed ? 1 : 0.05;
        hue = isPressed ? hueBase + u * 0.3 : u * 0.6;
        break;
      }

      case 8: {
        const twinkle = Math.pow(
          Math.max(0, Math.sin(2 * Math.PI * (t * sp * 0.6 + rand(idx, 1)))),
          14,
        );
        intensity = 0.04 + twinkle;
        hue = rand(idx, 2);
        break;
      }

      case 10: {
        const total = 82;
        const head = Math.floor(((t * sp * 0.35) % 1) * total);
        const index = KEY_RECT_INDEX[idx] ?? 0;
        const distance = Math.min(
          Math.abs(index - head),
          total - Math.abs(index - head),
        );
        intensity = distance < 7 ? Math.pow(1 - distance / 7, 2) : 0.04;
        hue = u * 0.4 + t * 0.02;
        break;
      }

      case 11: {
        const wave = Math.sin(2 * Math.PI * (u * 1.1 - t * sp * 0.25) + Math.sin(v * 3 + t * 0.6) * 0.6);
        intensity = 0.25 + 0.75 * (0.5 + 0.5 * wave);
        hue = 0.45 + u * 0.35 + t * 0.02;
        break;
      }

      case 12:
        intensity = pressed.has(idx) ? 1 : 0;
        hue = hueBase + u * 0.25;
        break;

      case 13: {
        const band = Math.max(0, Math.sin(2 * Math.PI * (u * 3 - t * sp * 0.6)));
        intensity = Math.pow(band, 3);
        hue = u * 0.6 + t * 0.02;
        break;
      }

      case 15: {
        const radius = Math.hypot(u - 0.5, (v - 0.5) * 0.45) * 2;
        intensity = Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * (radius * 1.8 - t * sp * 0.5)), 2);
        hue = radius * 0.7 + t * 0.02;
        break;
      }

      case 16: {
        intensity = Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * (v * 2 - t * sp * 0.6)), 3);
        hue = 0.5 + v * 0.3 + t * 0.02;
        break;
      }

      case 17: {
        const distance = Math.abs(u - 0.5) * 2;
        intensity = Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * (distance * 1.6 - t * sp * 0.6)), 2);
        hue = u * 0.5 + t * 0.02;
        break;
      }

      default:
        intensity = 1;
        hue = u;
        break;
    }

    const base = forceStatic || !colorful ? staticRgb : hsv(hue, 1, 1);
    out[idx] = scale(base, clamp01(intensity) * bscale);
  }

  return out;
}

/** Frame from an explicit matrixIdx -> hex map (per-key / software stream). */
export function frameFromHexMap(
  colors: Record<number, string>,
  dim = 1,
): Record<number, Rgb> {
  const out: Record<number, Rgb> = {};
  for (const [key, hex] of Object.entries(colors)) {
    const rgb = hexToRgb(hex);
    out[Number(key)] = scale(rgb, dim);
  }
  return out;
}

/** Stable row-major index used by the snake effect. */
const KEY_RECT_INDEX: Record<number, number> = Object.fromEntries(
  Object.keys(KEY_POSITIONS)
    .map(Number)
    .sort((a, b) => {
      const pa = KEY_POSITIONS[a];
      const pb = KEY_POSITIONS[b];
      return pa.row - pb.row || pa.u - pb.u;
    })
    .map((idx, order) => [idx, order]),
);

import { KEY_RECTS, VIEW } from './keyboardGeometry';
import type { Rgb } from './effects';
import type { KeyboardVariant } from './keyboardVariant';

export interface DrawOptions {
  showLabels?: boolean;
  glow?: boolean;
  selected?: number | null;
  pressed?: Set<number>;
  modified?: Set<number>;
  fnKey?: number;
  plate?: boolean;
  dim?: number;
  appearance?: 'product' | 'lighting';
  variant?: KeyboardVariant;
}

interface Palette {
  plateTop: string;
  plateBottom: string;
  plateBorder: string;
  baseTop: string;
  baseBottom: string;
  baseLabel: string;
  modTop: string;
  modBottom: string;
  modLabel: string;
  accentTop: string;
  accentBottom: string;
  accentLabel: string;
  knobTop: string;
  knobBottom: string;
  knobCenter: string;
  selected: string;
  modified: string;
  fnKey: string;
}

const BLACK_GOLD: Palette = {
  plateTop: '#23252b',
  plateBottom: '#0b0c0f',
  plateBorder: 'rgba(255,255,255,0.09)',
  baseTop: '#363a4b',
  baseBottom: '#252836',
  baseLabel: '#e8b64b',
  modTop: '#202127',
  modBottom: '#141519',
  modLabel: '#e8b64b',
  accentTop: '#ffd43b',
  accentBottom: '#e3a900',
  accentLabel: '#1b1b1b',
  knobTop: '#d9dbe0',
  knobBottom: '#8f939b',
  knobCenter: '#16171b',
  selected: '#ff5c8a',
  modified: '#f5b942',
  fnKey: '#7aa7ff',
};

const WHITE_BLACK: Palette = {
  plateTop: '#f3f4f6',
  plateBottom: '#d6dae1',
  plateBorder: 'rgba(0,0,0,0.12)',
  baseTop: '#ffffff',
  baseBottom: '#eceef2',
  baseLabel: '#2a2d34',
  modTop: '#d8dfe9',
  modBottom: '#c3ccd9',
  modLabel: '#2a2d34',
  accentTop: '#2b2d33',
  accentBottom: '#17181c',
  accentLabel: '#f2f3f5',
  knobTop: '#eceef1',
  knobBottom: '#b7bcc5',
  knobCenter: '#1b1c20',
  selected: '#c2185b',
  modified: '#b45309',
  fnKey: '#3949ab',
};

/** Yellow (black/gold) or black (white/black) accent keycaps. */
const ACCENT_KEYS = new Set<number>([0, 35, 81, 77, 82, 83, 89]);

/** Darker modifiers and the nav column in the black/gold colourway. */
const MODIFIER_KEYS = new Set<number>([
  2, 3, 4, 5, 11, 17, 53, 59, 70, 79, 80, 84, 85, 86, 87,
]);

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

const luminance = (rgb: Rgb) =>
  (rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114) / 255;

export function drawKeyboard(
  canvas: HTMLCanvasElement,
  colors: Record<number, Rgb>,
  options: DrawOptions = {},
): void {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;

  const dpr = window.devicePixelRatio || 1;
  const pixelWidth = Math.round(width * dpr);
  const pixelHeight = Math.round(height * dpr);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const appearance = options.appearance ?? 'lighting';
  const palette = options.variant === 'white-black' ? WHITE_BLACK : BLACK_GOLD;
  const scale = Math.min(width / VIEW.w, height / VIEW.h);
  const ox = (width - VIEW.w * scale) / 2 - VIEW.x * scale;
  const oy = (height - VIEW.h * scale) / 2 - VIEW.y * scale;
  ctx.translate(ox, oy);
  const s = (value: number) => value * scale;

  const showLabels = options.showLabels !== false;
  const glow = options.glow !== false && appearance === 'lighting';
  const pressed = options.pressed ?? new Set<number>();
  const modified = options.modified ?? new Set<number>();
  const dim = options.dim ?? 1;

  if (options.plate !== false) {
    const plate = ctx.createLinearGradient(0, s(VIEW.y), 0, s(VIEW.y + VIEW.h));
    plate.addColorStop(0, palette.plateTop);
    plate.addColorStop(1, palette.plateBottom);
    ctx.fillStyle = plate;
    roundRect(ctx, s(VIEW.x + 2), s(VIEW.y + 2), s(VIEW.w - 4), s(VIEW.h - 4), s(14));
    ctx.fill();
    ctx.strokeStyle = palette.plateBorder;
    ctx.lineWidth = Math.max(1, s(1.1));
    ctx.stroke();
  }

  const lit = KEY_RECTS.map((key) => {
    const rgb = colors[key.matrixIdx] ?? [0, 0, 0];
    return { key, rgb, value: Math.max(...rgb) / 255 };
  });

  if (glow) {
    ctx.save();
    for (const { key, rgb, value } of lit) {
      if (value < 0.04 || key.isKnob) continue;
      ctx.shadowColor = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.8 * value * dim})`;
      ctx.shadowBlur = s(16);
      ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.5 * value * dim})`;
      roundRect(ctx, s(key.x + 3), s(key.y + 3), s(key.w - 9), s(key.h - 9), s(5));
      ctx.fill();
    }
    ctx.restore();
  }

  for (const { key, rgb, value } of lit) {
    const isPressed = pressed.has(key.matrixIdx);
    const lift = isPressed ? s(2.2) : 0;
    const x = s(key.x);
    const y = s(key.y) + lift;
    const w = s(key.w);
    const h = s(key.h);
    const isAccent = ACCENT_KEYS.has(key.matrixIdx);
    const isModifier = MODIFIER_KEYS.has(key.matrixIdx);

    if (key.isKnob) {
      const cx = x + w / 2;
      const cy = y + h / 2;
      const radius = Math.min(w, h) / 2;
      ctx.beginPath();
      ctx.arc(cx, cy + s(1.5), radius, 0, Math.PI * 2);
      ctx.fillStyle = palette.knobBottom;
      ctx.fill();
      const knob = ctx.createLinearGradient(0, cy - radius, 0, cy + radius);
      knob.addColorStop(0, palette.knobTop);
      knob.addColorStop(1, palette.knobBottom);
      ctx.beginPath();
      ctx.arc(cx, cy, radius - s(2), 0, Math.PI * 2);
      ctx.fillStyle = knob;
      ctx.fill();
      if (appearance === 'lighting' && value > 0.03) {
        ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.25 + 0.5 * value})`;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = palette.knobCenter;
      ctx.fill();
      continue;
    }

    const topColor = isAccent
      ? palette.accentTop
      : isModifier
        ? palette.modTop
        : palette.baseTop;
    const bottomColor = isAccent
      ? palette.accentBottom
      : isModifier
        ? palette.modBottom
        : palette.baseBottom;
    const labelColor = isAccent
      ? palette.accentLabel
      : isModifier
        ? palette.modLabel
        : palette.baseLabel;

    // Skirt
    roundRect(ctx, x, y, w, h, s(5));
    ctx.fillStyle = isAccent
      ? palette.accentBottom
      : isModifier
        ? palette.modBottom
        : palette.baseBottom;
    ctx.fill();

    // Top face
    const inset = s(2.4);
    const topX = x + inset;
    const topY = y + inset * 0.8;
    const topW = w - inset * 2;
    const topH = h - inset * 2.2;
    const face = ctx.createLinearGradient(0, topY, 0, topY + topH);
    face.addColorStop(0, topColor);
    face.addColorStop(1, bottomColor);
    roundRect(ctx, topX, topY, topW, topH, s(4));
    ctx.fillStyle = face;
    ctx.fill();

    if (appearance === 'lighting' && value > 0.02) {
      ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.18 + 0.55 * value * dim})`;
      ctx.fill();
    }

    // Marks
    if (options.selected === key.matrixIdx) {
      ctx.strokeStyle = palette.selected;
      ctx.lineWidth = Math.max(1.6, s(2.1));
      roundRect(ctx, x - s(0.8), y - s(0.8), w + s(1.6), h + s(1.6), s(6));
      ctx.stroke();
    } else if (modified.has(key.matrixIdx)) {
      ctx.strokeStyle = palette.modified;
      ctx.lineWidth = Math.max(1.4, s(1.8));
      roundRect(ctx, x + s(0.4), y + s(0.4), w - s(0.8), h - s(0.8), s(5));
      ctx.stroke();
    } else if (options.fnKey === key.matrixIdx) {
      ctx.strokeStyle = palette.fnKey;
      ctx.lineWidth = Math.max(1.2, s(1.5));
      roundRect(ctx, x + s(0.8), y + s(0.8), w - s(1.6), h - s(1.6), s(5));
      ctx.stroke();
    }

    if (showLabels) {
      const litLabel =
        appearance === 'lighting' && value > 0.35
          ? luminance(rgb) > 0.55
            ? 'rgba(10,10,14,0.9)'
            : 'rgba(248,249,252,0.95)'
          : null;
      ctx.fillStyle = litLabel ?? labelColor;
      const fontSize = Math.max(6, Math.min(10, (key.label.length > 4 ? 7.4 : 9.2) * scale));
      ctx.font = `600 ${fontSize}px "Inter Variable", Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(key.label, x + w / 2, y + h / 2 + s(0.4), w - s(4));
    }
  }
}

/** Hit-test a pointer position in CSS pixels against the logical geometry. */
export function keyAtPoint(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
): number | null {
  const bounds = canvas.getBoundingClientRect();
  const width = bounds.width;
  const height = bounds.height;
  if (!width || !height) return null;

  const scale = Math.min(width / VIEW.w, height / VIEW.h);
  const ox = (width - VIEW.w * scale) / 2 - VIEW.x * scale;
  const oy = (height - VIEW.h * scale) / 2 - VIEW.y * scale;
  const x = (clientX - bounds.left - ox) / scale;
  const y = (clientY - bounds.top - oy) / scale;

  for (const key of KEY_RECTS) {
    if (key.isKnob) {
      const cx = key.x + key.w / 2;
      const cy = key.y + key.h / 2;
      if (Math.hypot(x - cx, y - cy) <= key.w / 2) return key.matrixIdx;
      continue;
    }
    if (x >= key.x && x <= key.x + key.w && y >= key.y && y <= key.y + key.h) {
      return key.matrixIdx;
    }
  }
  return null;
}

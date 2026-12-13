import { AULA_F75_LAYOUT, type KeyDefinition } from '../types/hid';

/**
 * Logical keyboard geometry derived from the verified F75 matrix layout.
 * One unit is 44 px, keys are separated by a 5 px visual gap, and rows are
 * 52 px apart. The canvas renderer scales this space uniformly, so these
 * numbers are only a coordinate system, not CSS pixels.
 */
const UNIT = 44;
const GAP = 5;
const ROW_HEIGHT = 44;
const ROW_STRIDE = 52;
const PAD = 12;

export interface KeyRect {
  matrixIdx: number;
  label: string;
  row: number;
  col: number;
  width: number;
  x: number;
  y: number;
  w: number;
  h: number;
  isKnob: boolean;
  definition: KeyDefinition;
}

const rectFor = (definition: KeyDefinition): KeyRect => {
  const width = definition.width ?? 1;
  if (definition.isKnob) {
    return {
      matrixIdx: definition.matrixIdx,
      label: definition.label,
      row: definition.row,
      col: definition.col,
      width: 1,
      x: definition.col * UNIT,
      y: definition.row * ROW_STRIDE + 2,
      w: ROW_HEIGHT - 4,
      h: ROW_HEIGHT - 4,
      isKnob: true,
      definition,
    };
  }

  return {
    matrixIdx: definition.matrixIdx,
    label: definition.label,
    row: definition.row,
    col: definition.col,
    width,
    x: definition.col * UNIT,
    y: definition.row * ROW_STRIDE,
    w: width * UNIT - GAP,
    h: ROW_HEIGHT,
    isKnob: false,
    definition,
  };
};

export const KEY_RECTS: KeyRect[] = AULA_F75_LAYOUT.map(rectFor);

export const KEY_RECT_BY_INDEX: Record<number, KeyRect> = Object.fromEntries(
  KEY_RECTS.map((rect) => [rect.matrixIdx, rect]),
);

const maxX = Math.max(...KEY_RECTS.map((r) => r.x + r.w));
const maxY = Math.max(...KEY_RECTS.map((r) => r.y + r.h));

export const VIEW = {
  x: -PAD,
  y: -PAD,
  w: maxX + PAD * 2,
  h: maxY + PAD * 2,
};

export const VIEW_ASPECT = VIEW.w / VIEW.h;

export interface NormalizedPosition {
  u: number;
  v: number;
  row: number;
}

/** Normalised key centres used by the effect formulas. */
export const KEY_POSITIONS: Record<number, NormalizedPosition> = Object.fromEntries(
  KEY_RECTS.map((rect) => [
    rect.matrixIdx,
    {
      u: (rect.x + rect.w / 2) / maxX,
      v: (rect.y + rect.h / 2) / maxY,
      row: rect.row,
    },
  ]),
);

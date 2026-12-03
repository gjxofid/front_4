import type { KeyboardLayout } from "@/lib/types";

/** a = alpha key, m = modifier, x = accent (Esc, Enter, arrows), g = empty gap */
type Kind = "a" | "m" | "x" | "g";
export type KeySpec = [width: number, kind: Kind];
export interface Row {
  keys: KeySpec[];
  /** extra vertical space above this row, in key units */
  gapAbove?: number;
}

const rep = (n: number, w: number, kind: Kind): KeySpec[] => Array.from({ length: n }, () => [w, kind] as KeySpec);

const ROWS_65: Row[] = [
  { keys: [[1, "x"], ...rep(12, 1, "a"), [2, "m"], [1, "m"]] },
  { keys: [[1.5, "m"], ...rep(12, 1, "a"), [1.5, "a"], [1, "m"]] },
  { keys: [[1.75, "m"], ...rep(11, 1, "a"), [2.25, "x"], [1, "m"]] },
  { keys: [[2.25, "m"], ...rep(10, 1, "a"), [1.75, "m"], [1, "x"], [1, "m"]] },
  { keys: [...rep(3, 1.25, "m"), [6.25, "a"], ...rep(3, 1, "m"), ...rep(3, 1, "x")] },
];

const F_ROW_75: Row = {
  keys: [[1, "x"], [0.75, "g"], ...rep(4, 1, "m"), [0.25, "g"], ...rep(4, 1, "a"), [0.25, "g"], ...rep(4, 1, "m"), [0.75, "g"], [1, "m"]],
};

const ROWS_75: Row[] = [
  F_ROW_75,
  // the number row starts with ` instead of Esc
  { keys: [[1, "a"], ...ROWS_65[0].keys.slice(1)], gapAbove: 0.25 },
  ...ROWS_65.slice(1),
];

const NAV: KeySpec[] = [[0.25, "g"], ...rep(3, 1, "m")];

const ROWS_TKL: Row[] = [
  { keys: [[1, "x"], [1, "g"], ...rep(4, 1, "m"), [0.5, "g"], ...rep(4, 1, "a"), [0.5, "g"], ...rep(4, 1, "m"), ...NAV] },
  { keys: [...rep(13, 1, "a"), [2, "m"], ...NAV], gapAbove: 0.5 },
  { keys: [[1.5, "m"], ...rep(12, 1, "a"), [1.5, "a"], ...NAV] },
  { keys: [[1.75, "m"], ...rep(11, 1, "a"), [2.25, "x"]] },
  { keys: [[2.25, "m"], ...rep(10, 1, "a"), [2.75, "m"], [1.25, "g"], [1, "x"]] },
  { keys: [...rep(3, 1.25, "m"), [6.25, "a"], ...rep(4, 1.25, "m"), [0.25, "g"], ...rep(3, 1, "x")] },
];

export const LAYOUT_ROWS: Record<KeyboardLayout, Row[]> = { "65": ROWS_65, "75": ROWS_75, tkl: ROWS_TKL };

export function layoutSize(rows: Row[]): { width: number; height: number } {
  const width = Math.max(...rows.map((r) => r.keys.reduce((s, [w]) => s + w, 0)));
  const height = rows.reduce((s, r) => s + 1 + (r.gapAbove ?? 0), 0);
  return { width, height };
}

export function keyCount(rows: Row[]): number {
  return rows.reduce((n, r) => n + r.keys.filter(([, k]) => k !== "g").length, 0);
}

export interface PlacedKey {
  /** centre of the key, in key units, with the whole board centred on 0,0 */
  x: number;
  y: number;
  width: number;
  kind: "a" | "m" | "x";
}

/** Key positions for the 3D model; the same rows the 2D SVG draws. */
export function placeKeys(rows: Row[]): { keys: PlacedKey[]; width: number; height: number } {
  const { width, height } = layoutSize(rows);
  const keys: PlacedKey[] = [];
  let top = 0;
  for (const row of rows) {
    top += row.gapAbove ?? 0;
    let left = 0;
    for (const [w, kind] of row.keys) {
      if (kind !== "g") keys.push({ x: left + w / 2 - width / 2, y: top + 0.5 - height / 2, width: w, kind });
      left += w;
    }
    top += 1;
  }
  return { keys, width, height };
}

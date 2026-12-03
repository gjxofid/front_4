import { describe, expect, it } from "vitest";
import { LAYOUT_ROWS, keyCount, placeKeys } from "@/components/preview/layouts";

describe("keyboard preview layouts", () => {
  it("draws the key counts the product page promises", () => {
    expect(keyCount(LAYOUT_ROWS["65"])).toBe(68);
    expect(keyCount(LAYOUT_ROWS["75"])).toBe(82);
    expect(keyCount(LAYOUT_ROWS.tkl)).toBe(87);
  });
});

describe("placeKeys", () => {
  it("places every drawn key, centred on the origin", () => {
    for (const layout of ["65", "75", "tkl"] as const) {
      const rows = LAYOUT_ROWS[layout];
      const { keys, width, height } = placeKeys(rows);
      expect(keys).toHaveLength(keyCount(rows));
      for (const k of keys) {
        expect(k.x - k.width / 2).toBeGreaterThanOrEqual(-width / 2 - 1e-9);
        expect(k.x + k.width / 2).toBeLessThanOrEqual(width / 2 + 1e-9);
        expect(Math.abs(k.y)).toBeLessThanOrEqual(height / 2);
      }
    }
  });

  it("puts Esc at the top-left on every layout", () => {
    for (const layout of ["65", "75", "tkl"] as const) {
      const { keys, width, height } = placeKeys(LAYOUT_ROWS[layout]);
      expect(keys[0]).toEqual({ x: 0.5 - width / 2, y: 0.5 - height / 2, width: 1, kind: "x" });
    }
  });
});

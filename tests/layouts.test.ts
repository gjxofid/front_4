import { describe, expect, it } from "vitest";
import { LAYOUT_ROWS, keyCount } from "@/components/preview/layouts";

describe("keyboard preview layouts", () => {
  it("draws the key counts the product page promises", () => {
    expect(keyCount(LAYOUT_ROWS["65"])).toBe(68);
    expect(keyCount(LAYOUT_ROWS["75"])).toBe(82);
    expect(keyCount(LAYOUT_ROWS.tkl)).toBe(87);
  });
});

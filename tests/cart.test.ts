import { describe, expect, it } from "vitest";
import { getProduct } from "@/data/products";
import { FREE_SHIPPING_FROM, SHIPPING_FEE, addLine, cartTotals, lineKey, setLineQty } from "@/lib/cart";
import { defaultSelection } from "@/lib/pricing";

const tgOne = getProduct("tg-one")!;
const mat = getProduct("felt-deskmat")!;
const base = defaultSelection(tgOne);

describe("lineKey", () => {
  it("does not depend on the order of options", () => {
    expect(lineKey("a", { x: "1", y: "2" })).toBe(lineKey("a", { y: "2", x: "1" }));
  });
});

describe("addLine", () => {
  it("merges the same combination into one line", () => {
    let { lines } = addLine([], tgOne, base, 1);
    ({ lines } = addLine(lines, tgOne, { ...base }, 2));
    expect(lines).toHaveLength(1);
    expect(lines[0].qty).toBe(3);
  });

  it("keeps different combinations as separate lines", () => {
    let { lines } = addLine([], tgOne, base, 1);
    ({ lines } = addLine(lines, tgOne, { ...base, layout: "75" }, 1));
    expect(lines).toHaveLength(2);
  });

  it("never goes past the stock of the scarcest component", () => {
    const s = { ...base, keycap: "cream-olive" }; // 6 left
    let r = addLine([], tgOne, s, 4);
    expect(r.added).toBe(4);
    r = addLine(r.lines, tgOne, s, 4);
    expect(r.added).toBe(2);
    expect(r.lines[0].qty).toBe(6);
    r = addLine(r.lines, tgOne, s, 1);
    expect(r.added).toBe(0);
  });

  it("caps a line at 10 even when stock is larger", () => {
    const r = addLine([], tgOne, base, 50);
    expect(r.lines[0].qty).toBe(10);
  });

  it("adds nothing for sold-out or incomplete selections", () => {
    expect(addLine([], tgOne, { ...base, switch: "blue-clicky" }, 1).added).toBe(0);
    expect(addLine([], tgOne, { layout: "65" }, 1).added).toBe(0);
    expect(addLine([], tgOne, base, 0).added).toBe(0);
  });
});

describe("setLineQty", () => {
  it("clamps between 1 and the line's limit", () => {
    const { lines } = addLine([], tgOne, { ...base, keycap: "cream-olive" }, 1);
    const key = lines[0].key;
    expect(setLineQty(lines, key, 0, getProduct)[0].qty).toBe(1);
    expect(setLineQty(lines, key, 99, getProduct)[0].qty).toBe(6);
    expect(setLineQty(lines, key, 3, getProduct)[0].qty).toBe(3);
  });
});

describe("cartTotals", () => {
  it("is all zero for an empty cart", () => {
    expect(cartTotals([], getProduct)).toEqual({ count: 0, subtotal: 0, shipping: 0, total: 0 });
  });

  it("charges shipping below the free-shipping line", () => {
    const { lines } = addLine([], mat, defaultSelection(mat), 1); // 39,000
    expect(cartTotals(lines, getProduct)).toEqual({
      count: 1,
      subtotal: 39000,
      shipping: SHIPPING_FEE,
      total: 39000 + SHIPPING_FEE,
    });
  });

  it("ships free from the threshold and up", () => {
    const { lines } = addLine([], mat, { size: "l", color: "charcoal" }, 1); // 51,000
    expect(51000).toBeGreaterThanOrEqual(FREE_SHIPPING_FROM);
    expect(cartTotals(lines, getProduct).shipping).toBe(0);
  });

  it("uses current catalogue prices and skips unknown products", () => {
    const lines = [
      { key: "x", slug: "tg-one", selection: { ...base, layout: "tkl" }, qty: 2 },
      { key: "y", slug: "removed-product", selection: {}, qty: 5 },
    ];
    expect(cartTotals(lines, getProduct)).toMatchObject({ count: 2, subtotal: (189000 + 40000) * 2 });
  });
});

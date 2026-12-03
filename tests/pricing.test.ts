import { describe, expect, it } from "vitest";
import { PRODUCTS, getProduct } from "@/data/products";
import {
  applyChoice,
  defaultSelection,
  describeSelection,
  isCompatible,
  isComplete,
  unitPrice,
  variantStock,
} from "@/lib/pricing";

const tgOne = getProduct("tg-one")!;

describe("defaultSelection", () => {
  it("fills every group with a compatible choice for every product", () => {
    for (const p of PRODUCTS) {
      const s = defaultSelection(p);
      expect(isComplete(p, s), p.slug).toBe(true);
      expect(isCompatible(p, s), p.slug).toBe(true);
    }
  });

  it("skips sold-out choices when an in-stock one exists", () => {
    const mat = getProduct("felt-deskmat")!;
    expect(defaultSelection(mat).color).toBe("charcoal");
    expect(defaultSelection(tgOne).switch).toBe("cream-linear");
  });
});

describe("unitPrice", () => {
  it("adds every chosen option's price to the base price", () => {
    const s = { layout: "tkl", switch: "silent-linear", keycap: "cream-olive", housing: "sand" };
    // 189,000 + 40,000 + 15,000 + 19,000 + 10,000
    expect(unitPrice(tgOne, s)).toBe(273000);
  });

  it("is the base price for the default selection when no option costs extra", () => {
    expect(unitPrice(tgOne, defaultSelection(tgOne))).toBe(189000);
  });
});

describe("variantStock", () => {
  it("is the scarcest tracked component", () => {
    const s = { layout: "65", switch: "brown-tactile", keycap: "cream-olive", housing: "silver" };
    expect(variantStock(tgOne, s)).toBe(6); // keycap 6 < switch 12 < housing 30
  });

  it("is 0 when any component is sold out", () => {
    const s = { layout: "65", switch: "blue-clicky", keycap: "milk-gray", housing: "silver" };
    expect(variantStock(tgOne, s)).toBe(0);
  });

  it("falls back to product stock when no choice tracks stock", () => {
    const rest = getProduct("walnut-wrist-rest")!;
    expect(variantStock(rest, defaultSelection(rest))).toBe(9);
  });

  it("is 0 for an incompatible combination", () => {
    const s = { layout: "65", switch: "lp-linear", keycap: "milk-gray", housing: "silver" };
    expect(isCompatible(tgOne, s)).toBe(false);
    expect(variantStock(tgOne, s)).toBe(0);
  });
});

describe("applyChoice", () => {
  it("moves the keycap to the low-profile set when a low-profile switch is picked", () => {
    const { selection, adjusted } = applyChoice(tgOne, defaultSelection(tgOne), "switch", "lp-linear");
    expect(selection.keycap).toBe("lp-graphite");
    expect(adjusted).toEqual([{ groupId: "keycap", from: "milk-gray", to: "lp-graphite" }]);
    expect(isCompatible(tgOne, selection)).toBe(true);
  });

  it("moves the switch back to a normal in-stock switch when a normal keycap is picked", () => {
    const lp = applyChoice(tgOne, defaultSelection(tgOne), "switch", "lp-linear").selection;
    const { selection, adjusted } = applyChoice(tgOne, lp, "keycap", "ink-orange");
    expect(selection.switch).toBe("cream-linear");
    expect(adjusted.map((a) => a.groupId)).toEqual(["switch"]);
  });

  it("changes nothing else when the pick is already compatible", () => {
    const { selection, adjusted } = applyChoice(tgOne, defaultSelection(tgOne), "layout", "75");
    expect(selection.layout).toBe("75");
    expect(adjusted).toEqual([]);
  });

  it("ignores unknown choices", () => {
    const start = defaultSelection(tgOne);
    expect(applyChoice(tgOne, start, "switch", "nope").selection).toBe(start);
  });
});

describe("describeSelection", () => {
  it("joins the chosen labels in group order", () => {
    expect(describeSelection(tgOne, defaultSelection(tgOne))).toBe("65% · 크림 리니어 · 밀크 그레이 · 실버");
  });
});

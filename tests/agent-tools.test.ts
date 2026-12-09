import { describe, expect, it } from "vitest";
import { PRODUCTS } from "@/data/products";
import {
  TOOL_NAMES,
  buildRecommendations,
  cheapestBuyable,
  checkVariant,
  getProductDetail,
  runTool,
  searchProducts,
  toolJsonSchema,
} from "@/lib/agent/tools";
import { unitPrice, variantStock } from "@/lib/pricing";
import type { Product } from "@/lib/types";

const byId = (slug: string) => PRODUCTS.find((p) => p.slug === slug) as Product;

describe("searchProducts", () => {
  it("filters by category and budget using the cheapest buyable combination", () => {
    const r = searchProducts(PRODUCTS, { category: "keyboard", maxPrice: 150_000 });
    expect(r.items.map((i) => i.slug)).toEqual(["tg-lite"]);
    expect(r.items[0].fromPrice).toBe(89_000);
  });

  it("prices a layout filter within that layout (TG-One 텐키리스 is +40,000)", () => {
    const r = searchProducts(PRODUCTS, { category: "keyboard", layout: "tkl" });
    expect(r.items.map((i) => [i.slug, i.fromPrice])).toEqual([
      ["tg-one", 229_000],
      ["tg-pro", 259_000],
    ]);
    // 229,000 is too much for a 200,000 budget even though TG-One 65% is 189,000
    expect(searchProducts(PRODUCTS, { layout: "tkl", category: "keyboard", maxPrice: 200_000 }).count).toBe(0);
  });

  it("searches option notes and specs, ignoring spaces and case", () => {
    expect(searchProducts(PRODUCTS, { keyword: "저 소음" }).items.map((i) => i.slug)).toContain("tg-one");
    expect(searchProducts(PRODUCTS, { keyword: "pbt" }).count).toBeGreaterThan(0);
  });

  it("explains an empty result instead of returning nothing", () => {
    const r = searchProducts(PRODUCTS, { category: "keyboard", maxPrice: 1_000 });
    expect(r.count).toBe(0);
    expect(r.note).toBeDefined();
  });

  it("never reports an out-of-stock combination as the from-price", () => {
    for (const p of PRODUCTS) {
      const c = cheapestBuyable(p);
      if (!c) continue;
      expect(variantStock(p, c.selection)).toBeGreaterThan(0);
      expect(unitPrice(p, c.selection)).toBe(c.price);
    }
  });
});

describe("getProductDetail", () => {
  it("returns options with stock labels and compatibility notes", () => {
    const d = getProductDetail(PRODUCTS, { slug: "tg-one" })!;
    const switches = d.optionGroups.find((g) => g.id === "switch")!.choices;
    expect(switches.find((c) => c.id === "blue-clicky")!.stock).toBe("품절");
    expect(switches.find((c) => c.id === "silent-linear")!.stock).toBe("재고 적음(5개)");
    expect(switches.find((c) => c.id === "lp-linear")!.requires).toContain("lp-graphite");
  });

  it("uses product stock when no choice tracks stock", () => {
    const d = getProductDetail(PRODUCTS, { slug: "walnut-wrist-rest" })!;
    expect(d.optionGroups[0].choices[0].stock).toBe("재고 9개");
  });

  it("returns undefined for an unknown slug", () => {
    expect(getProductDetail(PRODUCTS, { slug: "nope" })).toBeUndefined();
  });
});

describe("checkVariant", () => {
  it("fills missing groups and moves incompatible options like the product page does", () => {
    const v = checkVariant(PRODUCTS, { slug: "tg-one", selection: { switch: "lp-linear" } })!;
    expect(v.ok).toBe(true);
    expect(v.selection.keycap).toBe("lp-graphite");
    expect(v.adjusted).toEqual(["키캡: 밀크 그레이 → 로우 그래파이트"]);
    expect(v.unitPrice).toBe(unitPrice(byId("tg-one"), v.selection));
  });

  it("flags a request whose own choices conflict instead of silently changing it", () => {
    const v = checkVariant(PRODUCTS, { slug: "tg-one", selection: { keycap: "lp-graphite", switch: "cream-linear" } })!;
    expect(v.ok).toBe(false);
    expect(v.issues.join()).toContain("keycap=lp-graphite");
  });

  it("rejects sold-out combinations and unknown ids", () => {
    expect(checkVariant(PRODUCTS, { slug: "tg-one", selection: { switch: "blue-clicky" } })!.issues.join()).toContain("품절");
    const bad = checkVariant(PRODUCTS, { slug: "tg-one", selection: { color: "red", switch: "nope" } })!;
    expect(bad.ok).toBe(false);
    expect(bad.issues).toHaveLength(2);
  });
});

describe("buildRecommendations", () => {
  it("rebuilds price and stock on the server instead of trusting the model", () => {
    const r = buildRecommendations(PRODUCTS, {
      items: [{ slug: "tg-lite", selection: { switch: "silent-linear" }, reason: "저소음 스위치" }],
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.cards[0].unitPrice).toBe(89_000 + 15_000);
    expect(r.cards[0].stock).toBe(5);
  });

  it("refuses the whole set when one card is invalid, so the model fixes it", () => {
    const r = buildRecommendations(PRODUCTS, {
      items: [
        { slug: "tg-lite", selection: {}, reason: "입문용" },
        { slug: "tg-one", selection: { switch: "blue-clicky" }, reason: "클릭음" },
      ],
    });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors[0]).toContain("2번");
  });

  it("drops duplicate cards", () => {
    const item = { slug: "tg-lite", selection: {}, reason: "입문용" };
    const r = buildRecommendations(PRODUCTS, { items: [item, item] });
    expect(r.ok && r.cards).toHaveLength(1);
  });
});

describe("runTool", () => {
  it("turns bad input and unknown tools into readable errors instead of throwing", () => {
    expect(runTool(PRODUCTS, "delete_everything", {}).result.ok).toBe(false);
    const r = runTool(PRODUCTS, "search_products", { maxPrice: -5 });
    expect(r.result.ok).toBe(false);
    expect(r.result.ok === false && r.result.error).toContain("maxPrice");
    expect(runTool(PRODUCTS, "show_recommendations", { items: [] }).result.ok).toBe(false);
  });

  it("returns cards only from show_recommendations", () => {
    const r = runTool(PRODUCTS, "show_recommendations", { items: [{ slug: "cloth-mousepad", selection: {}, reason: "저렴함" }] });
    expect(r.cards).toHaveLength(1);
    expect(runTool(PRODUCTS, "search_products", {}).cards).toBeUndefined();
  });

  it("exposes an object JSON schema for every tool, without keywords APIs may reject", () => {
    for (const name of TOOL_NAMES) {
      const s = toolJsonSchema(name);
      expect(s.type).toBe("object");
      expect(JSON.stringify(s)).not.toContain("propertyNames");
      expect(JSON.stringify(s)).not.toContain("$schema");
    }
  });
});

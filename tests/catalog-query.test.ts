import { describe, expect, it } from "vitest";
import { PRODUCTS, getProduct } from "@/data/products";
import { DEFAULT_QUERY, parseQuery, queryHref, queryProducts } from "@/lib/catalog-query";
import { hasPriceRange, startingPrice } from "@/lib/pricing";

const q = (patch: Partial<typeof DEFAULT_QUERY>) => ({ ...DEFAULT_QUERY, ...patch });

describe("parseQuery", () => {
  it("reads valid params", () => {
    expect(parseQuery({ category: "keycaps", q: "  pbt ", sort: "price-asc", page: "2" })).toEqual({
      category: "keycaps",
      q: "pbt",
      sort: "price-asc",
      page: 2,
    });
  });

  it("falls back to defaults for junk", () => {
    expect(parseQuery({ category: "toString", sort: "__proto__", page: "-3" })).toEqual(DEFAULT_QUERY);
    expect(parseQuery({ page: "abc" }).page).toBe(1);
    expect(parseQuery({})).toEqual(DEFAULT_QUERY);
  });

  it("takes the first value of repeated params and caps the search length", () => {
    expect(parseQuery({ category: ["deskmat", "keycaps"] }).category).toBe("deskmat");
    expect(parseQuery({ q: "가".repeat(100) }).q).toHaveLength(40);
  });
});

describe("startingPrice", () => {
  it("adds the cheapest in-stock choice of each group", () => {
    expect(startingPrice(getProduct("tg-one")!)).toBe(189000);
    expect(startingPrice(getProduct("leather-deskmat")!)).toBe(29000);
  });

  it("knows which products have a price range", () => {
    expect(hasPriceRange(getProduct("tg-one")!)).toBe(true);
    expect(hasPriceRange(getProduct("cloth-mousepad")!)).toBe(false);
  });
});

describe("queryProducts", () => {
  it("filters by category", () => {
    const r = queryProducts(PRODUCTS, q({ category: "keyboard" }), 50);
    expect(r.items.map((p) => p.slug)).toEqual(["tg-one", "tg-lite", "tg-pro"]);
  });

  it("searches names, taglines, categories and option labels, ignoring spaces and case", () => {
    expect(queryProducts(PRODUCTS, q({ q: "tg one" })).items.map((p) => p.slug)).toEqual(["tg-one"]);
    // "크림 올리브" is a keycap option, so the keyboards and keycap set that offer it match
    expect(queryProducts(PRODUCTS, q({ q: "크림올리브" })).items.map((p) => p.slug)).toEqual([
      "tg-one",
      "tg-lite",
      "pbt-keycap-set",
      "tg-pro",
    ]);
    expect(queryProducts(PRODUCTS, q({ q: "데스크 매트" })).total).toBe(3);
  });

  it("returns an empty page for no matches", () => {
    expect(queryProducts(PRODUCTS, q({ q: "없는상품" }))).toEqual({ items: [], total: 0, page: 1, pageCount: 1 });
  });

  it("sorts by starting price both ways without changing the input", () => {
    const before = PRODUCTS.map((p) => p.slug);
    const asc = queryProducts(PRODUCTS, q({ sort: "price-asc" }), 50).items.map(startingPrice);
    const desc = queryProducts(PRODUCTS, q({ sort: "price-desc" }), 50).items.map(startingPrice);
    expect(asc).toEqual([...asc].sort((a, b) => a - b));
    expect(desc).toEqual([...asc].reverse());
    expect(PRODUCTS.map((p) => p.slug)).toEqual(before);
  });

  it("sorts by Korean name", () => {
    const names = queryProducts(PRODUCTS, q({ sort: "name" }), 50).items.map((p) => p.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "ko")));
  });

  it("paginates and clamps an out-of-range page", () => {
    const p1 = queryProducts(PRODUCTS, q({}), 4);
    expect(p1).toMatchObject({ total: PRODUCTS.length, page: 1, pageCount: Math.ceil(PRODUCTS.length / 4) });
    expect(p1.items).toHaveLength(4);
    const last = queryProducts(PRODUCTS, q({ page: 99 }), 4);
    expect(last.page).toBe(last.pageCount);
    expect(last.items.length).toBeGreaterThan(0);
  });
});

describe("queryHref", () => {
  it("leaves defaults out of the URL", () => {
    expect(queryHref(DEFAULT_QUERY, {})).toBe("/products");
  });

  it("resets to page 1 when a filter changes, keeps the page when paging", () => {
    const at3 = q({ category: "keycaps", page: 3 });
    expect(queryHref(at3, { sort: "name" })).toBe("/products?category=keycaps&sort=name");
    expect(queryHref(at3, { page: 2 })).toBe("/products?category=keycaps&page=2");
  });

  it("encodes Korean search text", () => {
    expect(queryHref(DEFAULT_QUERY, { q: "키캡" })).toBe("/products?q=%ED%82%A4%EC%BA%A1");
  });
});

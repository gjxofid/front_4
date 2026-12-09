import { describe, expect, it } from "vitest";
import { getProduct } from "@/data/products";
import { defaultSelection } from "@/lib/pricing";
import { productHref, selectionFromSearch, selectionToSearch } from "@/lib/selection-url";
import type { Product } from "@/lib/types";

const one = getProduct("tg-one") as Product;

describe("selection ⇄ URL", () => {
  it("puts only non-default choices in the URL", () => {
    expect(selectionToSearch(one, defaultSelection(one))).toBe("");
    expect(productHref(one, { ...defaultSelection(one), layout: "tkl", switch: "silent-linear" })).toBe(
      "/products/tg-one?layout=tkl&switch=silent-linear",
    );
    expect(productHref(one)).toBe("/products/tg-one");
  });

  it("round-trips a selection", () => {
    const sel = { ...defaultSelection(one), layout: "tkl", housing: "sand", switch: "silent-linear" };
    const q = new URLSearchParams(selectionToSearch(one, sel));
    expect(selectionFromSearch(one, q)).toEqual(sel);
  });

  it("applies compatibility rules like a click and ignores unknown values", () => {
    const sel = selectionFromSearch(one, new URLSearchParams("switch=lp-linear&color=red&housing=nope"));
    expect(sel.switch).toBe("lp-linear");
    expect(sel.keycap).toBe("lp-graphite");
    expect(sel.housing).toBe(defaultSelection(one).housing);
  });
});

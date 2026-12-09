import { applyChoice, defaultSelection, findChoice } from "./pricing";
import type { Product, Selection } from "./types";

/*
 * Option selection ⇄ URL query, so a link can open a product with options already chosen
 * (assistant cards, cart lines). Only choices that differ from the default go in the URL.
 */

export function selectionToSearch(product: Product, selection: Selection): string {
  const base = defaultSelection(product);
  const params = new URLSearchParams();
  for (const g of product.optionGroups) {
    const id = selection[g.id];
    if (id && id !== base[g.id] && findChoice(product, g.id, id)) params.set(g.id, id);
  }
  const q = params.toString();
  return q ? `?${q}` : "";
}

export function productHref(product: Product, selection?: Selection): string {
  return `/products/${product.slug}${selection ? selectionToSearch(product, selection) : ""}`;
}

/**
 * Reads choices from the query and applies them the same way a click would (incompatible options move along).
 * Unknown groups or choices are ignored, so an old or hand-edited link still opens the page.
 */
export function selectionFromSearch(product: Product, params: Pick<URLSearchParams, "get">): Selection {
  let sel = defaultSelection(product);
  for (const g of product.optionGroups) {
    const id = params.get(g.id);
    if (id && findChoice(product, g.id, id)) sel = applyChoice(product, sel, g.id, id).selection;
  }
  return sel;
}

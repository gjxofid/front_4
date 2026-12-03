import { MAX_QTY_PER_LINE, isComplete, unitPrice, variantStock } from "./pricing";
import type { Product, Selection } from "./types";

export interface CartLine {
  /** product + options; the same combination always gives the same key */
  key: string;
  slug: string;
  selection: Selection;
  qty: number;
}

export const FREE_SHIPPING_FROM = 50000;
export const SHIPPING_FEE = 3000;

export function lineKey(slug: string, selection: Selection): string {
  const parts = Object.keys(selection)
    .sort()
    .map((k) => `${k}=${selection[k]}`);
  return [slug, ...parts].join("|");
}

/** Most units of this line the cart may hold. */
export function maxQty(product: Product, selection: Selection): number {
  return Math.min(variantStock(product, selection), MAX_QTY_PER_LINE);
}

export interface AddResult {
  lines: CartLine[];
  /** units actually added (may be fewer than asked because of stock) */
  added: number;
}

export function addLine(
  lines: CartLine[],
  product: Product,
  selection: Selection,
  qty: number,
): AddResult {
  if (!isComplete(product, selection) || qty < 1) return { lines, added: 0 };
  const key = lineKey(product.slug, selection);
  const limit = maxQty(product, selection);
  const existing = lines.find((l) => l.key === key);
  const current = existing?.qty ?? 0;
  const nextQty = Math.min(current + Math.floor(qty), limit);
  const added = Math.max(nextQty - current, 0);
  if (added === 0) return { lines, added: 0 };
  if (existing) {
    return { lines: lines.map((l) => (l.key === key ? { ...l, qty: nextQty } : l)), added };
  }
  return { lines: [...lines, { key, slug: product.slug, selection: { ...selection }, qty: nextQty }], added };
}

/** Set a line's quantity, clamped to 1..maxQty. Unknown products leave the lines unchanged. */
export function setLineQty(lines: CartLine[], key: string, qty: number, getProduct: (slug: string) => Product | undefined): CartLine[] {
  return lines.map((l) => {
    if (l.key !== key) return l;
    const product = getProduct(l.slug);
    if (!product) return l;
    const limit = Math.max(maxQty(product, l.selection), 1);
    return { ...l, qty: Math.min(Math.max(Math.floor(qty), 1), limit) };
  });
}

export interface CartTotals {
  count: number;
  subtotal: number;
  shipping: number;
  total: number;
}

/**
 * Prices come from the catalogue, never from what was stored,
 * so a stale cart can't keep an old price. Lines for unknown products are skipped.
 */
export function cartTotals(lines: CartLine[], getProduct: (slug: string) => Product | undefined): CartTotals {
  let count = 0;
  let subtotal = 0;
  for (const l of lines) {
    const product = getProduct(l.slug);
    if (!product) continue;
    count += l.qty;
    subtotal += unitPrice(product, l.selection) * l.qty;
  }
  const shipping = count === 0 || subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
  return { count, subtotal, shipping, total: subtotal + shipping };
}

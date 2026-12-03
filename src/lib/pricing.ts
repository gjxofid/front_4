import type { Choice, OptionGroup, Product, Selection } from "./types";

export const MAX_QTY_PER_LINE = 10;

export function findChoice(product: Product, groupId: string, choiceId: string | undefined): Choice | undefined {
  return product.optionGroups.find((g) => g.id === groupId)?.choices.find((c) => c.id === choiceId);
}

function chosen(product: Product, selection: Selection): Choice[] {
  return product.optionGroups
    .map((g) => findChoice(product, g.id, selection[g.id]))
    .filter((c): c is Choice => c !== undefined);
}

/** A selection is complete when every group has a valid choice. */
export function isComplete(product: Product, selection: Selection): boolean {
  return product.optionGroups.every((g) => findChoice(product, g.id, selection[g.id]) !== undefined);
}

/** `requires` rules only bind groups the product actually has. */
function ruleHolds(product: Product, selection: Selection, choice: Choice): boolean {
  const rule = choice.requires;
  if (!rule) return true;
  if (!product.optionGroups.some((g) => g.id === rule.group)) return true;
  return rule.anyOf.includes(selection[rule.group]);
}

/** True when no chosen option's `requires` rule is broken. */
export function isCompatible(product: Product, selection: Selection): boolean {
  return chosen(product, selection).every((c) => ruleHolds(product, selection, c));
}

/** Would picking `choice` for `group` work with the rest of the selection, both ways? */
export function isChoiceCompatible(product: Product, selection: Selection, group: OptionGroup, choice: Choice): boolean {
  const next = { ...selection, [group.id]: choice.id };
  if (!ruleHolds(product, next, choice)) return false;
  // other chosen options whose rule points at this group
  return chosen(product, next).every((c) => c.requires?.group !== group.id || ruleHolds(product, next, c));
}

export function unitPrice(product: Product, selection: Selection): number {
  return chosen(product, selection).reduce((sum, c) => sum + c.priceDelta, product.basePrice);
}

/**
 * Units available for this exact combination: the scarcest tracked component.
 * Products whose choices track no stock use `product.stock`.
 */
export function variantStock(product: Product, selection: Selection): number {
  if (!isCompatible(product, selection)) return 0;
  const tracked = chosen(product, selection).filter((c) => c.stock !== undefined);
  if (tracked.length === 0) return product.stock;
  return Math.min(...tracked.map((c) => c.stock as number));
}

/** First choice in each group that is in stock and compatible with what came before it. */
export function defaultSelection(product: Product): Selection {
  const selection: Selection = {};
  for (const group of product.optionGroups) {
    const usable = group.choices.filter((c) => isChoiceCompatible(product, selection, group, c));
    const pick = usable.find((c) => c.stock === undefined || c.stock > 0) ?? usable[0] ?? group.choices[0];
    selection[group.id] = pick.id;
  }
  return selection;
}

export interface ApplyResult {
  selection: Selection;
  /** groups whose choice was changed automatically to keep the combination valid */
  adjusted: { groupId: string; from: string; to: string }[];
}

/**
 * Pick `choiceId` in `groupId`. If that breaks a `requires` rule elsewhere,
 * the other groups move to their first compatible choice (in stock if possible).
 */
export function applyChoice(product: Product, selection: Selection, groupId: string, choiceId: string): ApplyResult {
  if (!findChoice(product, groupId, choiceId)) return { selection, adjusted: [] };
  const next: Selection = { ...selection, [groupId]: choiceId };
  const adjusted: ApplyResult["adjusted"] = [];

  for (const group of product.optionGroups) {
    if (group.id === groupId) continue;
    const current = findChoice(product, group.id, next[group.id]);
    if (current && isChoiceCompatible(product, next, group, current)) continue;
    const usable = group.choices.filter((c) => isChoiceCompatible(product, next, group, c));
    const pick = usable.find((c) => c.stock === undefined || c.stock > 0) ?? usable[0];
    if (!pick) continue; // nothing fits; isCompatible() will report it
    adjusted.push({ groupId: group.id, from: next[group.id], to: pick.id });
    next[group.id] = pick.id;
  }
  return { selection: next, adjusted };
}

/** Readable summary such as "75% · 크림 리니어 · 밀크 그레이". */
export function describeSelection(product: Product, selection: Selection): string {
  return chosen(product, selection)
    .map((c) => c.label)
    .join(" · ");
}

/**
 * Lowest price a shopper can actually pay: base + the cheapest in-stock choice of each group.
 * Shown as "…원부터" on cards and used for price sorting.
 */
export function startingPrice(product: Product): number {
  return product.optionGroups.reduce((sum, g) => {
    const available = g.choices.filter((c) => c.stock === undefined || c.stock > 0);
    const pool = available.length > 0 ? available : g.choices;
    return sum + Math.min(...pool.map((c) => c.priceDelta));
  }, product.basePrice);
}

/** True when options change the price, so the card says "…부터". */
export function hasPriceRange(product: Product): boolean {
  return product.optionGroups.some((g) => new Set(g.choices.map((c) => c.priceDelta)).size > 1);
}

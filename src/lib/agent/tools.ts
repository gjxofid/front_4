import { z } from "zod";
import { CATEGORY_LABELS, type Category, type KeyboardLayout, type Product, type Selection } from "../types.ts";
import { applyChoice, defaultSelection, describeSelection, findChoice, isComplete, isCompatible, unitPrice, variantStock } from "../pricing.ts";

/*
 * Shopping-assistant tools. Pure functions over the product catalogue, so the same code runs
 * in the agent loop, in the MCP server and in unit tests.
 *
 * Every tool is read-only. Prices and stock always come from lib/pricing, never from the model:
 * the recommendation cards the shopper sees are rebuilt from these results.
 */

export const LAYOUT_LABELS: Record<KeyboardLayout, string> = { "65": "65%", "75": "75%", tkl: "텐키리스" };
const CATEGORIES = Object.keys(CATEGORY_LABELS) as [Category, ...Category[]];
const LAYOUTS = Object.keys(LAYOUT_LABELS) as [KeyboardLayout, ...KeyboardLayout[]];

export const MAX_RECOMMENDATIONS = 3;
const MAX_SEARCH_RESULTS = 10;
/** stock at or below this is reported as "적음" */
const LOW_STOCK = 5;
/** guard against catalogues whose option groups multiply into too many combinations */
const MAX_COMBINATIONS = 5000;

// ---------- input schemas (also turned into the JSON schema the model sees) ----------

export const searchInput = z.object({
  category: z.enum(CATEGORIES).optional().describe("keyboard=키보드, keycaps=키캡, deskmat=데스크 매트·마우스패드, accessory=손목 받침대·케이블"),
  maxPrice: z.number().int().positive().max(10_000_000).optional().describe("예산 상한(원). 구매 가능한 조합 중 가장 싼 가격이 이 값 이하인 상품만"),
  layout: z.enum(LAYOUTS).optional().describe("키보드 배열: 65, 75, tkl(텐키리스). 손목 받침대 길이에도 적용"),
  keyword: z.string().trim().max(30).optional().describe("상품명·설명·옵션·스펙에서 찾을 단어 (예: 저소음, 알루미늄, PBT)"),
});

export const productInput = z.object({
  slug: z.string().trim().min(1).max(60).describe("search_products 결과의 slug"),
});

const selectionSchema = z
  .record(z.string().max(40), z.string().max(40))
  .describe("옵션 그룹 id → 선택지 id. 빠진 그룹은 기본값(재고 있는 첫 선택지)으로 채움");

export const variantInput = z.object({
  slug: z.string().trim().min(1).max(60),
  selection: selectionSchema,
});

export const recommendInput = z.object({
  items: z
    .array(
      z.object({
        slug: z.string().trim().min(1).max(60),
        selection: selectionSchema,
        reason: z.string().trim().min(1).max(200).describe("이 조합을 추천하는 이유 한두 문장 (상품 데이터에 있는 사실만)"),
      }),
    )
    .min(1)
    .max(MAX_RECOMMENDATIONS),
});

// ---------- helpers ----------

function normalize(text: string): string {
  return text.toLowerCase().replace(/[\s\-·_%]/g, "");
}

function searchText(p: Product): string {
  const options = p.optionGroups.flatMap((g) => g.choices.flatMap((c) => [c.label, c.note ?? ""]));
  const specs = p.specs.flatMap((s) => [s.label, s.value]);
  return normalize([p.name, p.tagline, p.description, CATEGORY_LABELS[p.category], ...options, ...specs].join(" "));
}

/** Every combination of one choice per group (small catalogue, so brute force is fine). */
function* combinations(product: Product): Generator<Selection> {
  const groups = product.optionGroups;
  const total = groups.reduce((n, g) => n * Math.max(g.choices.length, 1), 1);
  if (total > MAX_COMBINATIONS) {
    yield defaultSelection(product);
    return;
  }
  const walk = function* (i: number, acc: Selection): Generator<Selection> {
    if (i === groups.length) {
      yield { ...acc };
      return;
    }
    for (const c of groups[i].choices) {
      acc[groups[i].id] = c.id;
      yield* walk(i + 1, acc);
    }
    delete acc[groups[i].id];
  };
  yield* walk(0, {});
}

function layoutOf(product: Product, selection: Selection): KeyboardLayout | undefined {
  for (const g of product.optionGroups) {
    const layout = findChoice(product, g.id, selection[g.id])?.layout;
    if (layout) return layout;
  }
  return undefined;
}

function productLayouts(product: Product): KeyboardLayout[] {
  return [...new Set(product.optionGroups.flatMap((g) => g.choices.map((c) => c.layout).filter((l): l is KeyboardLayout => !!l)))];
}

/** Cheapest combination that can actually be bought (complete, compatible, in stock), optionally in one layout. */
export function cheapestBuyable(product: Product, layout?: KeyboardLayout): { selection: Selection; price: number } | undefined {
  let best: { selection: Selection; price: number } | undefined;
  for (const sel of combinations(product)) {
    if (layout && layoutOf(product, sel) !== layout) continue;
    if (!isComplete(product, sel) || !isCompatible(product, sel) || variantStock(product, sel) < 1) continue;
    const price = unitPrice(product, sel);
    if (!best || price < best.price) best = { selection: sel, price };
  }
  return best;
}

function stockLabel(stock: number | undefined): string {
  if (stock === undefined) return "재고 있음";
  if (stock <= 0) return "품절";
  if (stock <= LOW_STOCK) return `재고 적음(${stock}개)`;
  return `재고 ${stock}개`;
}

// ---------- tools ----------

export type ToolResult = { ok: true; data: unknown } | { ok: false; error: string };

export interface SearchItem {
  slug: string;
  name: string;
  category: string;
  tagline: string;
  /** cheapest price that can be bought now (within the layout, if one was asked for) */
  fromPrice: number | null;
  inStock: boolean;
  layouts: string[];
  optionGroups: string[];
}

export function searchProducts(catalog: Product[], input: z.input<typeof searchInput>): { count: number; items: SearchItem[]; note?: string } {
  const q = searchInput.parse(input);
  const needle = q.keyword ? normalize(q.keyword) : "";
  const items: SearchItem[] = [];
  for (const p of catalog) {
    if (q.category && p.category !== q.category) continue;
    if (q.layout && !productLayouts(p).includes(q.layout)) continue;
    if (needle && !searchText(p).includes(needle)) continue;
    const cheapest = cheapestBuyable(p, q.layout);
    if (q.maxPrice !== undefined && (!cheapest || cheapest.price > q.maxPrice)) continue;
    items.push({
      slug: p.slug,
      name: p.name,
      category: CATEGORY_LABELS[p.category],
      tagline: p.tagline,
      fromPrice: cheapest?.price ?? null,
      inStock: cheapest !== undefined,
      layouts: productLayouts(p).map((l) => LAYOUT_LABELS[l]),
      optionGroups: p.optionGroups.map((g) => g.label),
    });
  }
  // buyable first, then cheaper first
  items.sort((a, b) => Number(b.inStock) - Number(a.inStock) || (a.fromPrice ?? Infinity) - (b.fromPrice ?? Infinity));
  const shown = items.slice(0, MAX_SEARCH_RESULTS);
  return {
    count: items.length,
    items: shown,
    ...(items.length === 0 ? { note: "조건에 맞는 상품이 없습니다. 조건을 줄여 다시 검색하거나, 없다고 안내하세요." } : {}),
  };
}

export function getProductDetail(catalog: Product[], input: z.input<typeof productInput>) {
  const { slug } = productInput.parse(input);
  const p = catalog.find((x) => x.slug === slug);
  if (!p) return undefined;
  const tracksChoices = p.optionGroups.some((g) => g.choices.some((c) => c.stock !== undefined));
  return {
    slug: p.slug,
    name: p.name,
    category: CATEGORY_LABELS[p.category],
    tagline: p.tagline,
    description: p.description,
    basePrice: p.basePrice,
    specs: p.specs.map((s) => `${s.label}: ${s.value}`),
    optionGroups: p.optionGroups.map((g) => ({
      id: g.id,
      label: g.label,
      choices: g.choices.map((c) => ({
        id: c.id,
        label: c.label,
        ...(c.note ? { note: c.note } : {}),
        priceDelta: c.priceDelta,
        stock: c.stock !== undefined ? stockLabel(c.stock) : tracksChoices ? "따로 관리 안 함(다른 부품 재고를 따름)" : stockLabel(p.stock),
        ...(c.requires ? { requires: `${c.requires.group} 그룹에서 ${c.requires.anyOf.join(" 또는 ")} 선택 시에만 가능` } : {}),
      })),
    })),
    defaultSelection: defaultSelection(p),
  };
}

export interface VariantCheck {
  ok: boolean;
  slug: string;
  name: string;
  selection: Selection;
  description: string;
  unitPrice: number;
  stock: number;
  /** choices changed automatically to keep the combination compatible */
  adjusted: string[];
  issues: string[];
}

/**
 * Price and stock for a combination. Missing groups are filled from the default selection, then
 * each given choice is applied the same way the product page does (incompatible options move along).
 */
export function checkVariant(catalog: Product[], input: z.input<typeof variantInput>): VariantCheck | undefined {
  const { slug, selection } = variantInput.parse(input);
  const p = catalog.find((x) => x.slug === slug);
  if (!p) return undefined;

  const issues: string[] = [];
  const adjusted: string[] = [];
  let sel = defaultSelection(p);
  for (const [groupId, choiceId] of Object.entries(selection)) {
    const group = p.optionGroups.find((g) => g.id === groupId);
    if (!group) {
      issues.push(`'${groupId}'라는 옵션 그룹이 없습니다. 가능한 그룹: ${p.optionGroups.map((g) => g.id).join(", ")}`);
      continue;
    }
    if (!findChoice(p, groupId, choiceId)) {
      issues.push(`${group.label}에 '${choiceId}' 선택지가 없습니다. 가능한 값: ${group.choices.map((c) => c.id).join(", ")}`);
      continue;
    }
    const r = applyChoice(p, sel, groupId, choiceId);
    sel = r.selection;
    for (const a of r.adjusted) {
      const g = p.optionGroups.find((x) => x.id === a.groupId);
      adjusted.push(`${g?.label ?? a.groupId}: ${findChoice(p, a.groupId, a.from)?.label ?? a.from} → ${findChoice(p, a.groupId, a.to)?.label ?? a.to}`);
    }
  }
  // a later choice may have moved an earlier explicit one; report it instead of silently changing the request
  for (const [groupId, choiceId] of Object.entries(selection)) {
    if (findChoice(p, groupId, choiceId) && sel[groupId] !== choiceId) {
      issues.push(`요청한 ${groupId}=${choiceId}는 다른 옵션과 함께 쓸 수 없어 바뀌었습니다.`);
    }
  }

  const stock = variantStock(p, sel);
  if (!isCompatible(p, sel)) issues.push("함께 쓸 수 없는 옵션 조합입니다.");
  if (stock < 1) issues.push("이 조합은 품절입니다. 다른 선택지를 고르세요.");

  return {
    ok: issues.length === 0,
    slug: p.slug,
    name: p.name,
    selection: sel,
    description: describeSelection(p, sel),
    unitPrice: unitPrice(p, sel),
    stock,
    adjusted,
    issues,
  };
}

export interface RecommendationCard {
  slug: string;
  name: string;
  selection: Selection;
  description: string;
  unitPrice: number;
  stock: number;
  reason: string;
}

export function buildRecommendations(
  catalog: Product[],
  input: z.input<typeof recommendInput>,
): { ok: true; cards: RecommendationCard[] } | { ok: false; errors: string[] } {
  const { items } = recommendInput.parse(input);
  const errors: string[] = [];
  const cards: RecommendationCard[] = [];
  const seen = new Set<string>();
  items.forEach((item, i) => {
    const v = checkVariant(catalog, item);
    if (!v) {
      errors.push(`${i + 1}번: '${item.slug}' 상품이 없습니다.`);
      return;
    }
    if (!v.ok) {
      errors.push(`${i + 1}번(${v.name}): ${v.issues.join(" ")}`);
      return;
    }
    const key = `${v.slug}|${JSON.stringify(v.selection)}`;
    if (seen.has(key)) return; // same card twice
    seen.add(key);
    cards.push({ slug: v.slug, name: v.name, selection: v.selection, description: v.description, unitPrice: v.unitPrice, stock: v.stock, reason: item.reason });
  });
  return errors.length > 0 ? { ok: false, errors } : { ok: true, cards };
}

// ---------- dispatch (shared by the agent loop and the MCP server) ----------

export const TOOL_NAMES = ["search_products", "get_product", "check_variant", "show_recommendations"] as const;
export type ToolName = (typeof TOOL_NAMES)[number];

export const TOOL_SCHEMAS: Record<ToolName, z.ZodType> = {
  search_products: searchInput,
  get_product: productInput,
  check_variant: variantInput,
  show_recommendations: recommendInput,
};

export const TOOL_DESCRIPTIONS: Record<ToolName, string> = {
  search_products:
    "타건소 상품을 조건으로 찾는다. 카테고리·예산 상한·키보드 배열·키워드로 거를 수 있다. 각 상품의 '지금 살 수 있는 최저가(fromPrice)'를 준다. 추천하기 전에 반드시 먼저 호출한다.",
  get_product:
    "상품 하나의 설명, 스펙, 옵션 그룹과 선택지(가격 차이, 재고, 호환 조건)를 준다. 스위치 소리·느낌 같은 특성은 선택지 note에 있다.",
  check_variant:
    "특정 옵션 조합의 가격과 재고를 계산한다. 빠진 그룹은 기본값으로 채우고, 함께 쓸 수 없는 옵션은 자동으로 바뀐 내용(adjusted)을 알려준다.",
  show_recommendations:
    "고객 화면에 추천 상품 카드(최대 3개)를 띄운다. 카드의 가격·재고는 서버가 다시 계산한다. 품절이거나 잘못된 조합이면 오류를 돌려주니 고쳐서 다시 호출한다. 카드에는 [장바구니 담기] 버튼이 있고 고객이 직접 누른다.",
};

/** JSON Schema for the model, generated from the same Zod schema that validates the input. */
export function toolJsonSchema(name: ToolName): Record<string, unknown> {
  const schema = z.toJSONSchema(TOOL_SCHEMAS[name], { io: "input" }) as Record<string, unknown>;
  delete schema.$schema;
  return stripKeys(schema, ["propertyNames"]) as Record<string, unknown>;
}

/** Drop JSON Schema keywords that tool-use APIs may not accept (Zod still checks them on input). */
function stripKeys(value: unknown, keys: string[]): unknown {
  if (Array.isArray(value)) return value.map((v) => stripKeys(v, keys));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).filter(([k]) => !keys.includes(k)).map(([k, v]) => [k, stripKeys(v, keys)]));
  }
  return value;
}

export interface ToolRun {
  /** what goes back to the model */
  result: ToolResult;
  /** one short line for the progress UI */
  summary: string;
  /** cards to show when show_recommendations succeeded */
  cards?: RecommendationCard[];
}

/** Validate input and run one tool. Never throws: bad input becomes an error the model can read and fix. */
export function runTool(catalog: Product[], name: string, input: unknown): ToolRun {
  if (!(TOOL_NAMES as readonly string[]).includes(name)) {
    return { result: { ok: false, error: `알 수 없는 도구: ${name}` }, summary: "알 수 없는 도구" };
  }
  const tool = name as ToolName;
  const parsed = TOOL_SCHEMAS[tool].safeParse(input);
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => `${i.path.join(".") || "입력"}: ${i.message}`).join("; ");
    return { result: { ok: false, error: `입력이 올바르지 않습니다 — ${detail}` }, summary: "입력 오류" };
  }
  const args = parsed.data as never;

  switch (tool) {
    case "search_products": {
      const r = searchProducts(catalog, args);
      return { result: { ok: true, data: r }, summary: `${r.count}개 찾음` };
    }
    case "get_product": {
      const r = getProductDetail(catalog, args);
      return r
        ? { result: { ok: true, data: r }, summary: r.name }
        : { result: { ok: false, error: "그런 상품이 없습니다. search_products의 slug를 쓰세요." }, summary: "상품 없음" };
    }
    case "check_variant": {
      const r = checkVariant(catalog, args);
      return r
        ? { result: { ok: true, data: r }, summary: r.ok ? `${r.unitPrice.toLocaleString("ko-KR")}원 · ${stockLabel(r.stock)}` : "조합 확인 필요" }
        : { result: { ok: false, error: "그런 상품이 없습니다." }, summary: "상품 없음" };
    }
    case "show_recommendations": {
      const r = buildRecommendations(catalog, args);
      return r.ok
        ? { result: { ok: true, data: { shown: r.cards.length, cards: r.cards.map(({ name, description, unitPrice }) => ({ name, description, unitPrice })) } }, summary: `${r.cards.length}개 추천`, cards: r.cards }
        : { result: { ok: false, error: r.errors.join(" ") }, summary: "추천 조합 오류" };
    }
  }
}

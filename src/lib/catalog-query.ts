import { CATEGORY_LABELS, type Category, type Product } from "./types";
import { startingPrice } from "./pricing";

export const SORTS = {
  recommended: "추천순",
  "price-asc": "낮은 가격순",
  "price-desc": "높은 가격순",
  name: "이름순",
} as const;
export type Sort = keyof typeof SORTS;

export const PAGE_SIZE = 9;
const MAX_QUERY_LENGTH = 40;

export interface CatalogQuery {
  category: Category | "all";
  q: string;
  sort: Sort;
  page: number;
}

export const DEFAULT_QUERY: CatalogQuery = { category: "all", q: "", sort: "recommended", page: 1 };

type RawParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Read URL search params. Anything unknown or malformed falls back to the default, never throws. */
export function parseQuery(raw: RawParams): CatalogQuery {
  const category = first(raw.category);
  const sort = first(raw.sort);
  const page = Number.parseInt(first(raw.page), 10);
  return {
    category: Object.hasOwn(CATEGORY_LABELS, category) ? (category as Category) : "all",
    q: first(raw.q).trim().slice(0, MAX_QUERY_LENGTH),
    sort: Object.hasOwn(SORTS, sort) ? (sort as Sort) : "recommended",
    page: Number.isFinite(page) && page >= 1 ? page : 1,
  };
}

/** lower-case, no spaces: "TG one" matches "TG-One", "키 캡" matches "키캡" */
function normalize(text: string): string {
  return text.toLowerCase().replace(/[\s\-·_]/g, "");
}

function haystack(p: Product): string {
  const options = p.optionGroups.flatMap((g) => g.choices.map((c) => c.label));
  return normalize([p.name, p.tagline, CATEGORY_LABELS[p.category], ...options].join(" "));
}

export interface CatalogPage {
  items: Product[];
  total: number;
  /** page actually shown: clamped to 1..pageCount */
  page: number;
  pageCount: number;
}

export function queryProducts(products: Product[], query: CatalogQuery, pageSize = PAGE_SIZE): CatalogPage {
  const needle = normalize(query.q);
  let list = products.filter(
    (p) => (query.category === "all" || p.category === query.category) && (needle === "" || haystack(p).includes(needle)),
  );

  if (query.sort !== "recommended") {
    // copy first; ties keep catalogue order because Array.prototype.sort is stable
    list = [...list].sort((a, b) => {
      if (query.sort === "name") return a.name.localeCompare(b.name, "ko");
      const diff = startingPrice(a) - startingPrice(b);
      return query.sort === "price-asc" ? diff : -diff;
    });
  }

  const total = list.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(query.page, pageCount);
  return { items: list.slice((page - 1) * pageSize, page * pageSize), total, page, pageCount };
}

/**
 * Link to the list with some of the query changed. Defaults are left out of the URL.
 * Changing anything but the page goes back to page 1.
 */
export function queryHref(query: CatalogQuery, patch: Partial<CatalogQuery>): string {
  const next: CatalogQuery = { ...query, ...patch };
  if (!("page" in patch)) next.page = 1;
  const params = new URLSearchParams();
  if (next.category !== "all") params.set("category", next.category);
  if (next.q) params.set("q", next.q);
  if (next.sort !== "recommended") params.set("sort", next.sort);
  if (next.page > 1) params.set("page", String(next.page));
  const qs = params.toString();
  return qs ? `/products?${qs}` : "/products";
}

import { Search, SearchX } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { PRODUCTS } from "@/data/products";
import { type CatalogQuery, queryHref, queryProducts } from "@/lib/catalog-query";
import { CATEGORY_LABELS, type Category } from "@/lib/types";
import { ProductCard } from "../product/ProductCard";
import { SortSelect } from "./SortSelect";

const TABS: (Category | "all")[] = ["all", "keyboard", "keycaps", "deskmat", "accessory"];

export function Catalog({ query }: { query: CatalogQuery }) {
  const result = queryProducts(PRODUCTS, query);

  return (
    <>
      <nav aria-label="카테고리" className="-mx-4 overflow-x-auto px-4">
        <ul className="flex gap-2 whitespace-nowrap">
          {TABS.map((c) => {
            const active = query.category === c;
            return (
              <li key={c}>
                <Link
                  href={queryHref(query, { category: c })}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex h-10 items-center rounded-full border px-4 text-[15px] transition-colors ${
                    active ? "border-fg bg-fg text-white" : "border-line-strong bg-surface hover:border-fg"
                  }`}
                >
                  {c === "all" ? "전체" : CATEGORY_LABELS[c]}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <Form action="/products" role="search" className="mt-4 flex flex-wrap items-center gap-3">
        {query.category !== "all" && <input type="hidden" name="category" value={query.category} />}
        <div className="relative min-w-0 flex-1 basis-60">
          <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            name="q"
            defaultValue={query.q}
            maxLength={40}
            placeholder="상품명, 스위치, 색상으로 검색"
            aria-label="상품 검색"
            className="h-10 w-full rounded-full border border-line-strong bg-surface pl-11 pr-4 text-[15px] placeholder:text-muted"
          />
        </div>
        <SortSelect value={query.sort} />
        <button type="submit" className="h-10 rounded-full bg-fg px-5 text-[14px] font-medium text-white hover:bg-fg/85">
          검색
        </button>
      </Form>

      <p role="status" className="mt-6 text-[14px] text-muted">
        {query.q && (
          <>
            <strong className="font-semibold text-fg">‘{query.q}’</strong> 검색 결과{" "}
          </>
        )}
        <span className="tabular">{result.total}</span>개 상품
      </p>

      {result.total === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-[20px] border border-dashed border-line-strong px-6 py-16 text-center">
          <SearchX size={28} aria-hidden="true" className="text-muted" />
          <p className="mt-3 font-medium">조건에 맞는 상품이 없어요</p>
          <p className="mt-1 text-[14px] text-muted">검색어를 바꾸거나 다른 카테고리를 골라 보세요.</p>
          <Link
            href="/products"
            className="mt-5 rounded-full border border-line-strong px-5 py-2.5 text-[15px] hover:bg-surface-2"
          >
            조건 초기화
          </Link>
        </div>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {result.items.map((p) => (
            <li key={p.slug}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      )}

      {result.pageCount > 1 && <Pagination query={query} page={result.page} pageCount={result.pageCount} />}
    </>
  );
}

function Pagination({ query, page, pageCount }: { query: CatalogQuery; page: number; pageCount: number }) {
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1);
  const cell = "grid h-10 min-w-10 place-items-center rounded-full px-3 text-[15px]";
  return (
    <nav aria-label="페이지" className="mt-10 flex justify-center">
      <ul className="flex items-center gap-1">
        <li>
          {page > 1 ? (
            <Link href={queryHref(query, { page: page - 1 })} className={`${cell} hover:bg-surface-2`}>
              이전
            </Link>
          ) : (
            <span className={`${cell} text-muted/60`} aria-disabled="true">
              이전
            </span>
          )}
        </li>
        {pages.map((n) => (
          <li key={n}>
            <Link
              href={queryHref(query, { page: n })}
              aria-current={n === page ? "page" : undefined}
              className={`tabular ${cell} ${n === page ? "bg-fg text-white" : "hover:bg-surface-2"}`}
            >
              {n}
              {/* read as "1페이지"; the visible "1" stays the start of the name (WCAG 2.5.3) */}
              <span className="sr-only">페이지</span>
            </Link>
          </li>
        ))}
        <li>
          {page < pageCount ? (
            <Link href={queryHref(query, { page: page + 1 })} className={`${cell} hover:bg-surface-2`}>
              다음
            </Link>
          ) : (
            <span className={`${cell} text-muted/60`} aria-disabled="true">
              다음
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}

export function CatalogSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="flex gap-2">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-10 w-20 animate-pulse rounded-full bg-surface-2" />
        ))}
      </div>
      <div className="mt-4 h-10 animate-pulse rounded-full bg-surface-2" />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="rounded-[20px] border border-line bg-surface p-3">
            <div className="aspect-[4/3] animate-pulse rounded-[14px] bg-surface-2" />
            <div className="mt-3 h-4 w-2/3 animate-pulse rounded bg-surface-2" />
            <div className="mt-2 h-4 w-1/3 animate-pulse rounded bg-surface-2" />
          </div>
        ))}
      </div>
    </div>
  );
}

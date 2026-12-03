import type { Metadata } from "next";
import { Suspense } from "react";
import { Catalog, CatalogSkeleton } from "@/components/catalog/Catalog";
import { parseQuery } from "@/lib/catalog-query";

export const metadata: Metadata = {
  title: "전체 상품",
  description: "키보드, 키캡, 데스크 매트, 액세서리를 카테고리·검색·정렬로 찾아보세요.",
};

// The heading is prerendered; the list depends on the URL, so it streams in behind a skeleton.
export default function ProductsPage({ searchParams }: PageProps<"/products">) {
  return (
    <>
      <h1 className="mb-6 text-[28px] font-bold tracking-tight">전체 상품</h1>
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogFromUrl searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function CatalogFromUrl({ searchParams }: { searchParams: PageProps<"/products">["searchParams"] }) {
  return <Catalog query={parseQuery(await searchParams)} />;
}

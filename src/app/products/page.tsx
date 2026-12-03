import type { Metadata } from "next";
import { ProductCard } from "@/components/product/ProductCard";
import { PRODUCTS } from "@/data/products";

export const metadata: Metadata = { title: "전체 상품" };

// Prototype list: filters, sorting, search and pagination come in the next step.
export default function ProductsPage() {
  return (
    <>
      <h1 className="text-[28px] font-bold tracking-tight">전체 상품</h1>
      <p className="mt-1 text-muted">필터·정렬·검색은 다음 단계에서 추가합니다.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PRODUCTS.map((p) => (
          <ProductCard key={p.slug} product={p} />
        ))}
      </div>
    </>
  );
}

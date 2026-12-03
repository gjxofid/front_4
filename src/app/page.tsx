import Link from "next/link";
import { ProductCard } from "@/components/product/ProductCard";
import { PRODUCTS } from "@/data/products";

// Prototype home: the hero + bento layout comes in the next step.
export default function Home() {
  return (
    <>
      <section className="py-10 sm:py-16">
        <p className="text-[14px] font-medium text-accent">직접 조합하는 키보드</p>
        <h1 className="mt-3 max-w-2xl text-[34px] font-bold leading-[1.15] tracking-tight sm:text-[52px]">
          손에 맞는 한 대를,
          <br />
          고르는 동안 바로 보면서.
        </h1>
        <p className="mt-4 max-w-xl text-muted">
          배열·스위치·키캡·하우징을 바꾸면 가격과 재고, 미리보기가 그 자리에서 바뀝니다.
        </p>
        <Link
          href="/products/tg-one"
          className="mt-7 inline-flex h-12 items-center rounded-full bg-accent px-6 font-semibold text-white transition-colors hover:bg-accent-hover"
        >
          TG-One 조합해 보기
        </Link>
      </section>

      <section aria-labelledby="all-products">
        <h2 id="all-products" className="mb-5 text-xl font-semibold">
          전체 상품
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PRODUCTS.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      </section>
    </>
  );
}

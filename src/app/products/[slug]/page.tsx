import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductConfigurator } from "@/components/product/ProductConfigurator";
import { ProductReviews } from "@/components/server/ProductReviews";
import { PRODUCTS, getProduct } from "@/data/products";
import { SERVER_MODE } from "@/lib/mode";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const product = getProduct((await params).slug);
  if (!product) return {};
  return { title: product.name, description: product.tagline };
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const product = getProduct((await params).slug);
  if (!product) notFound();

  return (
    <>
      <nav aria-label="현재 위치" className="mb-6 text-[14px] text-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-fg">
              홈
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/products" className="hover:text-fg">
              전체 상품
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-fg">
            {product.name}
          </li>
        </ol>
      </nav>

      <ProductConfigurator product={product} />

      <section aria-labelledby="details" className="mt-16 max-w-3xl">
        <h2 id="details" className="sr-only">
          상품 정보
        </h2>
        <p className="leading-relaxed">{product.description}</p>
        <details className="group mt-6 border-y border-line" open>
          <summary className="flex cursor-pointer list-none items-center justify-between py-4 font-semibold [&::-webkit-details-marker]:hidden">
            사양
            <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <dl className="grid grid-cols-[7rem_1fr] gap-y-2 pb-5 text-[15px]">
            {product.specs.map((s) => (
              <div key={s.label} className="contents">
                <dt className="text-muted">{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
          </dl>
        </details>
      </section>

      {SERVER_MODE && <ProductReviews slug={product.slug} productName={product.name} />}
    </>
  );
}

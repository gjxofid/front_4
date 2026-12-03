import Link from "next/link";
import { formatWon } from "@/lib/format";
import { defaultSelection, unitPrice } from "@/lib/pricing";
import type { Product } from "@/lib/types";
import { ProductPreview } from "../preview/ProductPreview";

export function ProductCard({ product }: { product: Product }) {
  const selection = defaultSelection(product);
  return (
    <Link
      href={`/products/${product.slug}`}
      className="group block rounded-[20px] border border-line bg-surface p-3 transition-shadow hover:shadow-card"
    >
      <div className="grid aspect-[4/3] place-items-center rounded-[14px] bg-surface-2 p-5">
        <ProductPreview
          product={product}
          selection={selection}
          className="w-full transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
      <div className="px-1 pb-1 pt-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-snug">{product.name}</h3>
          {product.badges?.[0] && (
            <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[12px] font-medium text-accent">
              {product.badges[0]}
            </span>
          )}
        </div>
        <p className="mt-1 line-clamp-1 text-[14px] text-muted">{product.tagline}</p>
        <p className="tabular mt-2 font-semibold">
          {formatWon(unitPrice(product, selection))}
          {product.optionGroups.some((g) => g.choices.some((c) => c.priceDelta > 0)) && (
            <span className="font-normal text-muted">부터</span>
          )}
        </p>
      </div>
    </Link>
  );
}

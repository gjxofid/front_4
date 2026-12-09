"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { getProduct } from "@/data/products";
import { type CartLine, maxQty } from "@/lib/cart";
import { formatWon } from "@/lib/format";
import { describeSelection, unitPrice } from "@/lib/pricing";
import { productHref } from "@/lib/selection-url";
import { useCart } from "@/store/cart";
import { ProductPreview } from "../preview/ProductPreview";
import { QtyStepper } from "./QtyStepper";

/** One cart line, used in the mini cart and on the cart page. */
export function CartLineRow({ line, size = "sm", onNavigate }: { line: CartLine; size?: "sm" | "lg"; onNavigate?: () => void }) {
  const { setQty, remove } = useCart();
  const p = getProduct(line.slug);
  if (!p) return null;
  const lg = size === "lg";

  return (
    <div className={`flex ${lg ? "gap-5 py-5" : "gap-4 py-4"}`}>
      <Link
        href={productHref(p, line.selection)}
        onClick={onNavigate}
        tabIndex={-1}
        aria-hidden="true"
        className={`grid shrink-0 place-items-center rounded-xl bg-surface-2 p-2 ${lg ? "h-24 w-32 sm:h-28 sm:w-36" : "h-20 w-24"}`}
      >
        <ProductPreview decorative product={p} selection={line.selection} className="w-full" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={productHref(p, line.selection)} onClick={onNavigate} className="font-medium leading-snug hover:underline">
          {p.name}
        </Link>
        <p className="mt-0.5 text-[13px] leading-snug text-muted">{describeSelection(p, line.selection)}</p>
        {lg && <p className="tabular mt-1 text-[13px] text-muted">개당 {formatWon(unitPrice(p, line.selection))}</p>}
        <div className="mt-2 flex items-center justify-between gap-2">
          <QtyStepper
            size="sm"
            value={line.qty}
            max={Math.max(maxQty(p, line.selection), 1)}
            onChange={(n) => setQty(line.key, n)}
            label={`${p.name} 수량`}
          />
          <p className="tabular font-semibold">{formatWon(unitPrice(p, line.selection) * line.qty)}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => remove(line.key)}
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-fg"
        aria-label={`${p.name} 삭제`}
      >
        <Trash2 size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

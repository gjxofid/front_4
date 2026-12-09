"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { getProduct } from "@/data/products";
import type { RecommendationCard as Card } from "@/lib/agent/tools";
import { productHref } from "@/lib/selection-url";
import { formatWon } from "@/lib/format";
import { useCart, useCartUi } from "@/store/cart";
import { ProductPreview } from "../preview/ProductPreview";

/**
 * One recommendation. Price and stock were recalculated on the server; adding to the cart goes
 * through the same cart rules as the product page and only happens when the shopper presses the button.
 */
export function RecommendationCard({ card, onNavigate }: { card: Card; onNavigate: () => void }) {
  const add = useCart((s) => s.add);
  const openCart = useCartUi((s) => s.setOpen);
  // the assistant is a modal <dialog>, so the page's toasts would be hidden behind it: confirm inline
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const titleId = useId();
  const product = getProduct(card.slug);
  if (!product) return null;

  function addToCart() {
    const added = add(product!, card.selection, 1);
    setNote(added === 0 ? { ok: false, text: "더 담을 수 없어요 (재고 또는 한 줄 최대 수량)" } : { ok: true, text: "장바구니에 1개 담았어요" });
  }

  return (
    <article aria-labelledby={titleId} className="rounded-2xl border border-line bg-surface p-3">
      <div className="flex gap-3">
        <div className="grid h-20 w-24 shrink-0 place-items-center rounded-xl bg-surface-2 p-2" aria-hidden="true">
          <ProductPreview product={product} selection={card.selection} className="w-full" decorative />
        </div>
        <div className="min-w-0 flex-1">
          <h3 id={titleId} className="text-[15px] font-semibold leading-snug">
            {card.name}
          </h3>
          <p className="mt-0.5 text-[13px] text-muted">{card.description}</p>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
            <span className="tabular font-semibold">{formatWon(card.unitPrice)}</span>
            <span className={`text-[12px] ${card.stock <= 5 ? "text-accent" : "text-muted"}`}>
              {card.stock <= 5 ? `재고 ${card.stock}개 남음` : "재고 있음"}
            </span>
          </p>
        </div>
      </div>
      <p className="mt-2 text-[14px] leading-relaxed">{card.reason}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Link
          href={productHref(product, card.selection)}
          onClick={onNavigate}
          className="grid h-11 place-items-center rounded-full border border-line-strong text-[14px] font-medium hover:bg-surface-2"
        >
          상세 보기
        </Link>
        <button
          type="button"
          onClick={addToCart}
          className="h-11 rounded-full bg-accent text-[14px] font-semibold text-white hover:bg-accent-hover"
        >
          장바구니 담기
        </button>
      </div>
      <p role="status" className={note ? "mt-2 flex flex-wrap items-center gap-2 text-[13px]" : ""}>
        {note && (
          <>
            <span className={note.ok ? "text-ok" : "text-danger"}>{note.text}</span>
            {note.ok && (
              <button
                type="button"
                className="font-medium underline underline-offset-2"
                onClick={() => {
                  onNavigate();
                  openCart(true);
                }}
              >
                장바구니 보기
              </button>
            )}
          </>
        )}
      </p>
    </article>
  );
}

"use client";

import { X, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { getProduct } from "@/data/products";
import { FREE_SHIPPING_FROM, cartTotals, maxQty } from "@/lib/cart";
import { formatWon } from "@/lib/format";
import { describeSelection, unitPrice } from "@/lib/pricing";
import { useCart, useCartUi } from "@/store/cart";
import { ProductPreview } from "../preview/ProductPreview";
import { QtyStepper } from "./QtyStepper";

/** Mini cart in a native <dialog>: focus is trapped and Esc closes it for free. */
export function CartDrawer() {
  const ref = useRef<HTMLDialogElement>(null);
  const open = useCartUi((s) => s.open);
  const setOpen = useCartUi((s) => s.setOpen);
  const { lines, setQty, remove } = useCart();
  const totals = cartTotals(lines, getProduct);
  const toFree = FREE_SHIPPING_FROM - totals.subtotal;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-labelledby="cart-title"
      onClose={() => setOpen(false)}
      // a click on the backdrop lands on the dialog element itself
      onClick={(e) => e.target === e.currentTarget && setOpen(false)}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id="cart-title" className="text-lg font-semibold">
            장바구니 <span className="tabular text-muted">{totals.count}</span>
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="grid h-10 w-10 place-items-center rounded-full hover:bg-surface-2"
            aria-label="장바구니 닫기"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <p className="font-medium">장바구니가 비어 있어요</p>
            <p className="text-[14px] text-muted">마음에 드는 조합을 만들어 담아 보세요.</p>
            <Link
              href="/products"
              onClick={() => setOpen(false)}
              className="mt-2 rounded-full border border-line-strong px-5 py-2.5 text-[15px] hover:bg-surface-2"
            >
              상품 보러 가기
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {lines.map((l) => {
                const p = getProduct(l.slug);
                if (!p) return null;
                return (
                  <li key={l.key} className="flex gap-4 py-4">
                    <div className="grid h-20 w-24 shrink-0 place-items-center rounded-xl bg-surface-2 p-2">
                      <ProductPreview decorative product={p} selection={l.selection} className="w-full" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium leading-snug">{p.name}</p>
                      <p className="mt-0.5 text-[13px] leading-snug text-muted">{describeSelection(p, l.selection)}</p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <QtyStepper
                          size="sm"
                          value={l.qty}
                          max={maxQty(p, l.selection)}
                          onChange={(n) => setQty(l.key, n)}
                          label={`${p.name} 수량`}
                        />
                        <p className="tabular font-semibold">{formatWon(unitPrice(p, l.selection) * l.qty)}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(l.key)}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-fg"
                      aria-label={`${p.name} 삭제`}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="border-t border-line px-5 py-4 pb-[max(16px,env(safe-area-inset-bottom))]">
              <dl className="space-y-1.5 text-[15px]">
                <div className="flex justify-between">
                  <dt className="text-muted">상품 금액</dt>
                  <dd className="tabular">{formatWon(totals.subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">배송비</dt>
                  <dd className="tabular">{totals.shipping === 0 ? "무료" : formatWon(totals.shipping)}</dd>
                </div>
                <div className="flex justify-between pt-1.5 text-lg font-semibold">
                  <dt>합계</dt>
                  <dd className="tabular">{formatWon(totals.total)}</dd>
                </div>
              </dl>
              {toFree > 0 && (
                <p className="mt-2 text-[13px] text-muted">{formatWon(toFree)} 더 담으면 무료 배송</p>
              )}
              <button
                type="button"
                disabled
                className="mt-4 h-12 w-full rounded-full bg-accent font-semibold text-white disabled:opacity-60"
                title="주문서는 다음 단계에서 만듭니다"
              >
                주문하기 (준비 중)
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

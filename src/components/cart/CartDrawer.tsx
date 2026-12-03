"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { getProduct } from "@/data/products";
import { cartTotals } from "@/lib/cart";
import { useCart, useCartUi } from "@/store/cart";
import { CartLineRow } from "./CartLineRow";
import { Totals } from "./Totals";

/** Mini cart in a native <dialog>: focus is trapped and Esc closes it for free. */
export function CartDrawer() {
  const ref = useRef<HTMLDialogElement>(null);
  const open = useCartUi((s) => s.open);
  const setOpen = useCartUi((s) => s.setOpen);
  const lines = useCart((s) => s.lines);
  const totals = cartTotals(lines, getProduct);
  const close = () => setOpen(false);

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
      onClose={close}
      // a click on the backdrop lands on the dialog element itself
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id="cart-title" className="text-lg font-semibold">
            장바구니 <span className="tabular text-muted">{totals.count}</span>
          </h2>
          <button
            type="button"
            onClick={close}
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
              onClick={close}
              className="mt-2 rounded-full border border-line-strong px-5 py-2.5 text-[15px] hover:bg-surface-2"
            >
              상품 보러 가기
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {lines.map((l) => (
                <li key={l.key}>
                  <CartLineRow line={l} onNavigate={close} />
                </li>
              ))}
            </ul>
            <div className="border-t border-line px-5 py-4 pb-[max(16px,env(safe-area-inset-bottom))]">
              <Totals totals={totals} />
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Link
                  href="/cart"
                  onClick={close}
                  className="grid h-12 place-items-center rounded-full border border-line-strong font-medium hover:bg-surface-2"
                >
                  장바구니 보기
                </Link>
                <Link
                  href="/checkout"
                  onClick={close}
                  className="grid h-12 place-items-center rounded-full bg-accent font-semibold text-white hover:bg-accent-hover"
                >
                  주문하기
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

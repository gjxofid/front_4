"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { getProduct } from "@/data/products";
import { cartTotals } from "@/lib/cart";
import { useCart } from "@/store/cart";
import { CartLineRow } from "./CartLineRow";
import { Totals } from "./Totals";

export function CartView() {
  const lines = useCart((s) => s.lines);
  const hydrated = useCart((s) => s.hydrated);
  const clear = useCart((s) => s.clear);
  const totals = cartTotals(lines, getProduct);

  if (!hydrated) return <div className="h-64 animate-pulse rounded-[20px] bg-surface-2" aria-hidden="true" />;

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-[20px] border border-dashed border-line-strong px-6 py-20 text-center">
        <ShoppingBag size={28} aria-hidden="true" className="text-muted" />
        <p className="mt-3 font-medium">장바구니가 비어 있어요</p>
        <p className="mt-1 text-[14px] text-muted">마음에 드는 조합을 만들어 담아 보세요.</p>
        <Link href="/products" className="mt-5 rounded-full bg-fg px-5 py-2.5 text-[15px] text-white hover:bg-fg/85">
          상품 보러 가기
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
      <section aria-label="담은 상품">
        <div className="flex items-center justify-between border-b border-line pb-3 text-[14px] text-muted">
          <p>
            <span className="tabular">{totals.count}</span>개 상품
          </p>
          <button type="button" onClick={clear} className="rounded-full px-3 py-1 hover:bg-surface-2 hover:text-fg">
            전체 삭제
          </button>
        </div>
        <ul className="divide-y divide-line">
          {lines.map((l) => (
            <li key={l.key}>
              <CartLineRow line={l} size="lg" />
            </li>
          ))}
        </ul>
      </section>

      <aside aria-label="결제 금액" className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-[20px] border border-line bg-surface p-6">
          <Totals totals={totals} />
          <Link
            href="/checkout"
            className="mt-5 grid h-12 place-items-center rounded-full bg-accent font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            주문하기
          </Link>
          <p className="mt-3 text-center text-[13px] text-muted">가상 쇼핑몰이라 실제로 결제되지 않아요.</p>
        </div>
      </aside>
    </div>
  );
}

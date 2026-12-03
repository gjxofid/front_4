import { type CartTotals, FREE_SHIPPING_FROM } from "@/lib/cart";
import { formatWon } from "@/lib/format";

export function Totals({ totals, showFreeShippingHint = true }: { totals: CartTotals; showFreeShippingHint?: boolean }) {
  const toFree = FREE_SHIPPING_FROM - totals.subtotal;
  const progress = Math.min(totals.subtotal / FREE_SHIPPING_FROM, 1);
  return (
    <>
      <dl className="space-y-1.5 text-[15px]">
        <div className="flex justify-between">
          <dt className="text-muted">상품 금액</dt>
          <dd className="tabular">{formatWon(totals.subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">배송비</dt>
          <dd className="tabular">{totals.shipping === 0 ? "무료" : formatWon(totals.shipping)}</dd>
        </div>
        <div className="flex justify-between border-t border-line pt-2.5 text-lg font-semibold">
          <dt>합계</dt>
          <dd className="tabular">{formatWon(totals.total)}</dd>
        </div>
      </dl>
      {showFreeShippingHint && totals.count > 0 && toFree > 0 && (
        <div className="mt-3">
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
            <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${progress * 100}%` }} />
          </div>
          <p className="mt-1.5 text-[13px] text-muted">
            <span className="tabular">{formatWon(toFree)}</span> 더 담으면 무료 배송
          </p>
        </div>
      )}
    </>
  );
}

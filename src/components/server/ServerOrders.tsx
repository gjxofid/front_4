"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatWon } from "@/lib/format";
import { ORDER_STATUS_LABEL, type ServerOrder } from "@/lib/order-status";
import { apiFetch } from "@/kit/validation/client";

export interface ServerOrdersState {
  orders: ServerOrder[] | null;
  error: string | null;
}

export function useServerOrders(enabled: boolean): ServerOrdersState {
  const [state, setState] = useState<ServerOrdersState>({ orders: null, error: null });
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    apiFetch<{ orders: ServerOrder[] }>("/api/orders")
      .then((r) => alive && setState({ orders: r.orders, error: null }))
      .catch((e: Error) => alive && setState({ orders: [], error: e.message }));
    return () => {
      alive = false;
    };
  }, [enabled]);
  return state;
}

export function ServerOrderList({ state, empty }: { state: ServerOrdersState; empty: React.ReactNode }) {
  if (state.error) return <p role="alert" className="text-danger">{state.error}</p>;
  if (!state.orders) return <div className="h-32 animate-pulse rounded-[18px] bg-surface-2" aria-hidden="true" />;
  if (state.orders.length === 0) return <>{empty}</>;
  return (
    <ul className="space-y-3">
      {state.orders.map((o) => (
        <li key={o.orderNumber}>
          <Link
            href={o.status === "PENDING" ? `/checkout/pay?order=${o.orderNumber}` : `/orders/complete?order=${o.orderNumber}`}
            className="flex items-center justify-between gap-3 rounded-[18px] border border-line bg-surface px-4 py-4 transition-shadow hover:shadow-card sm:px-5"
          >
            {/* left side shrinks and truncates; the status and price never wrap under it */}
            <div className="min-w-0 flex-1">
              <p className="tabular text-[13px] text-muted">{new Date(o.createdAt).toLocaleDateString("ko-KR")}</p>
              <p className="mt-0.5 font-medium leading-snug">{o.orderName}</p>
              <p className="tabular mt-0.5 truncate text-[12px] text-muted">{o.orderNumber}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className={`text-[13px] ${o.status === "PAID" ? "text-ok" : "text-muted"}`}>{ORDER_STATUS_LABEL[o.status] ?? o.status}</p>
              <p className="tabular font-semibold">{formatWon(o.amount)}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

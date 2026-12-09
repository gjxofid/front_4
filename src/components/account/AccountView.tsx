"use client";

import { Heart, Package } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { getProduct } from "@/data/products";
import { formatWon } from "@/lib/format";
import { SERVER_MODE } from "@/lib/mode";
import { useAccount } from "@/store/account";
import { useOrders } from "@/store/orders";
import { ProductCard } from "../product/ProductCard";
import { ServerOrderList, useServerOrders } from "../server/ServerOrders";
import { useSessionUser } from "./useSessionUser";

type Tab = "orders" | "wishlist";
const TABS: { id: Tab; label: string }[] = [
  { id: "orders", label: "주문 내역" },
  { id: "wishlist", label: "찜 목록" },
];

export function AccountView() {
  const { ready: sessionReady, user, logout } = useSessionUser();
  const wishHydrated = useAccount((s) => s.hydrated);
  const hydrated = sessionReady && wishHydrated;
  const wishlist = useAccount((s) => s.wishlist);
  const toggleWish = useAccount((s) => s.toggleWish);
  const demoOrders = useOrders((s) => s.orders);
  const serverOrders = useServerOrders(SERVER_MODE && user !== null);
  const [tab, setTab] = useState<Tab>("orders");
  const uid = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  if (!hydrated) return <div className="h-64 animate-pulse rounded-[20px] bg-surface-2" aria-hidden="true" />;

  if (!user) {
    return (
      <div className="mx-auto max-w-md rounded-[24px] border border-line bg-surface px-6 py-14 text-center">
        <h1 className="text-[24px] font-bold">마이페이지</h1>
        <p className="mt-2 text-muted">주문 내역과 찜 목록을 보려면 로그인해 주세요.</p>
        <Link
          href="/login?next=/account"
          className="mt-6 inline-flex h-12 items-center rounded-full bg-fg px-6 font-semibold text-white hover:bg-fg/85"
        >
          로그인
        </Link>
      </div>
    );
  }

  const orderCount = SERVER_MODE ? (serverOrders.orders?.length ?? 0) : demoOrders.length;
  const counts: Record<Tab, number> = { orders: orderCount, wishlist: wishlist.length };
  const wished = wishlist.map(getProduct).filter((p) => p !== undefined);

  // arrow keys move between tabs (WAI-ARIA tabs pattern, automatic activation)
  function onTabKey(e: React.KeyboardEvent, index: number) {
    const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    const target = e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : (index + delta + TABS.length) % TABS.length;
    if (delta === 0 && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    setTab(TABS[target].id);
    tabRefs.current[target]?.focus();
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[14px] text-muted">{user.demo ? "데모 계정" : "내 계정"}</p>
          <h1 className="text-[28px] font-bold tracking-tight">{user.name}님, 반가워요</h1>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="h-10 rounded-full border border-line-strong px-4 text-[14px] hover:bg-surface-2"
        >
          로그아웃
        </button>
      </div>

      <div role="tablist" aria-label="마이페이지" className="mt-8 flex gap-6 border-b border-line">
        {TABS.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            role="tab"
            type="button"
            id={`${uid}-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`${uid}-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            onKeyDown={(e) => onTabKey(e, i)}
            className={`-mb-px border-b-2 pb-3 text-[16px] transition-colors ${
              tab === t.id ? "border-fg font-semibold" : "border-transparent text-muted hover:text-fg"
            }`}
          >
            {t.label} <span className="tabular text-muted">{counts[t.id]}</span>
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`${uid}-panel-orders`}
        aria-labelledby={`${uid}-tab-orders`}
        hidden={tab !== "orders"}
        tabIndex={0}
        className="pt-6 outline-none"
      >
        {SERVER_MODE ? (
          <ServerOrderList state={serverOrders} empty={<Empty icon={<Package size={26} aria-hidden="true" />} text="아직 주문 내역이 없어요." />} />
        ) : demoOrders.length === 0 ? (
          <Empty icon={<Package size={26} aria-hidden="true" />} text="아직 주문 내역이 없어요." />
        ) : (
          <ul className="space-y-3">
            {demoOrders.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/orders/complete?id=${o.id}`}
                  className="flex items-center justify-between gap-3 rounded-[18px] border border-line bg-surface px-4 py-4 transition-shadow hover:shadow-card sm:px-5"
                >
                  {/* left side shrinks and truncates; the price never wraps under it */}
                  <div className="min-w-0 flex-1">
                    <p className="tabular text-[13px] text-muted">{new Date(o.createdAt).toLocaleDateString("ko-KR")}</p>
                    <p className="mt-0.5 font-medium leading-snug">
                      {o.items[0].name}
                      {o.items.length > 1 && <span className="text-muted"> 외 {o.items.length - 1}건</span>}
                    </p>
                    <p className="tabular mt-0.5 truncate text-[12px] text-muted">{o.id}</p>
                  </div>
                  <p className="tabular shrink-0 font-semibold">{formatWon(o.totals.total)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div
        role="tabpanel"
        id={`${uid}-panel-wishlist`}
        aria-labelledby={`${uid}-tab-wishlist`}
        hidden={tab !== "wishlist"}
        tabIndex={0}
        className="pt-6 outline-none"
      >
        {wished.length === 0 ? (
          <Empty icon={<Heart size={26} aria-hidden="true" />} text="상품 페이지에서 하트를 눌러 찜해 보세요." />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {wished.map((p) => (
              <li key={p.slug} className="relative">
                <ProductCard product={p} headingLevel={3} />
                <button
                  type="button"
                  onClick={() => toggleWish(p.slug)}
                  className="absolute right-5 top-5 rounded-full bg-surface/90 px-3 py-1.5 text-[13px] shadow-card hover:bg-surface"
                >
                  <span className="sr-only">{p.name} </span>찜 해제
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function Empty({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex flex-col items-center rounded-[20px] border border-dashed border-line-strong px-6 py-14 text-center text-muted">
      {icon}
      <p className="mt-3">{text}</p>
      <Link href="/products" className="mt-5 rounded-full border border-line-strong px-5 py-2.5 text-[15px] text-fg hover:bg-surface-2">
        상품 보러 가기
      </Link>
    </div>
  );
}

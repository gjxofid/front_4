"use client";

import { BarChart3, Eye, Package, ShoppingBag, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, use, useEffect, useState } from "react";
import { ApiError, apiFetch } from "@/kit/validation/client";

export interface AdminMe {
  role: string;
  permissions: string[];
  masked: boolean;
}

const AdminContext = createContext<AdminMe | null>(null);
export function useAdmin() {
  const me = use(AdminContext);
  if (!me) throw new Error("useAdmin은 AdminShell 안에서만");
  return me;
}

const NAV = [
  { href: "/admin", label: "개요", icon: BarChart3 },
  { href: "/admin/orders", label: "주문", icon: ShoppingBag },
  { href: "/admin/products", label: "상품·재고", icon: Package },
  { href: "/admin/customers", label: "고객", icon: Users },
] as const;

type State = { kind: "loading" } | { kind: "ok"; me: AdminMe } | { kind: "signed-out" } | { kind: "forbidden" } | { kind: "error"; message: string };

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    apiFetch<AdminMe>("/api/admin/me")
      .then((me) => setState({ kind: "ok", me }))
      .catch((e: unknown) => {
        if (e instanceof ApiError && e.status === 401) setState({ kind: "signed-out" });
        else if (e instanceof ApiError && e.status === 403) setState({ kind: "forbidden" });
        else setState({ kind: "error", message: e instanceof Error ? e.message : "불러오지 못했어요." });
      });
  }, []);

  if (state.kind === "loading") return <div className="h-96 animate-pulse rounded-[20px] bg-surface-2" aria-hidden="true" />;
  if (state.kind === "error") return <p role="alert" className="text-danger">{state.message}</p>;
  if (state.kind !== "ok") return <AdminGate signedIn={state.kind === "forbidden"} />;

  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  return (
    <AdminContext value={state.me}>
      <div className="grid gap-6 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-10">
        <nav aria-label="관리자 메뉴" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
          <p className="mb-3 hidden text-[13px] font-semibold uppercase tracking-wide text-muted lg:block">관리자</p>
          <ul className="flex gap-2 lg:sticky lg:top-24 lg:flex-col lg:gap-1">
            {NAV.map(({ href, label, icon: Icon }) => (
              <li key={href} className="shrink-0">
                <Link
                  href={href}
                  aria-current={active(href) ? "page" : undefined}
                  className={`flex h-10 items-center gap-2 rounded-full px-4 text-[15px] lg:rounded-xl ${
                    active(href) ? "bg-fg text-white" : "border border-line bg-surface hover:bg-surface-2 lg:border-0 lg:bg-transparent"
                  }`}
                >
                  <Icon size={17} aria-hidden="true" /> {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0">
          {state.me.masked && (
            <p className="mb-6 flex items-start gap-2 rounded-2xl bg-accent-soft px-4 py-3 text-[14px]">
              <Eye size={17} aria-hidden="true" className="mt-0.5 shrink-0" />
              <span>
                <strong className="font-semibold">읽기 전용 데모 관리자</strong>예요. 주문 취소·역할 변경은 꺼져 있고, 다른 방문자의 이름·이메일·주소는 가려서
                보여요. <span className="text-muted">대부분의 주문은 시드 스크립트로 만든 가상 데이터예요.</span>
              </span>
            </p>
          )}
          {children}
        </div>
      </div>
    </AdminContext>
  );
}

function AdminGate({ signedIn }: { signedIn: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function demo() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/demo-admin", { method: "POST" });
    if (res.ok) return window.location.reload();
    setBusy(false);
    setError(res.status === 429 ? "잠시 후 다시 시도해 주세요." : "데모 관리자 계정을 만들지 못했어요.");
  }
  return (
    <div className="mx-auto max-w-md rounded-[24px] border border-line bg-surface p-6 text-center sm:p-8">
      <h1 className="text-[24px] font-bold tracking-tight">관리자 화면</h1>
      <p className="mt-2 text-muted">{signedIn ? "이 계정은 관리자 권한이 없어요." : "관리자로 로그인해야 볼 수 있어요."}</p>
      <button
        type="button"
        onClick={demo}
        disabled={busy}
        className="mt-6 h-12 w-full rounded-full bg-accent font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
      >
        {busy ? "만드는 중…" : "읽기 전용으로 둘러보기"}
      </button>
      <p className="mt-2 text-[13px] text-muted">
        방문자마다 새 데모 관리자 계정이 만들어져요{signedIn ? " (지금 계정에서는 로그아웃돼요)" : ""}. 데이터는 볼 수만 있고 바꿀 수 없어요.
      </p>
      {error && <p role="alert" className="mt-3 text-[14px] text-danger">{error}</p>}
      {!signedIn && (
        <Link href="/login?next=/admin" className="mt-5 inline-block text-[14px] underline">
          관리자 계정으로 로그인
        </Link>
      )}
    </div>
  );
}

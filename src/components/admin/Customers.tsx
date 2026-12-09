"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { formatWon } from "@/lib/format";
import { ApiError, apiFetch } from "@/kit/validation/client";
import { useAdmin } from "./AdminShell";
import { fmtDate, PageTitle, Pager, useAdminData } from "./ui";

interface Row { id: string; name: string; email: string; role: string; joinedAt: string; orderCount: number; spent: number; lastOrderAt: string | null }
interface Page { items: Row[]; total: number; page: number; pageCount: number }
const ROLE_LABEL: Record<string, string> = { user: "고객", viewer: "데모 관리자", admin: "관리자" };

export function Customers() {
  const me = useAdmin();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const q = params.get("q") ?? "";
  const page = Number(params.get("page") ?? "1") || 1;
  const [draft, setDraft] = useState(q);
  const [msg, setMsg] = useState("");
  const { data, error, reload } = useAdminData<Page>(`/api/admin/customers?${new URLSearchParams({ ...(q && { q }), page: String(page) })}`);
  const canRole = me.permissions.includes("users:role");

  function go(next: Record<string, string | undefined>) {
    const u = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) {
      if (v) u.set(k, v);
      else u.delete(k);
    }
    if (!("page" in next)) u.delete("page");
    router.replace(`${pathname}?${u}`, { scroll: false });
  }

  async function setRole(id: string, role: string) {
    setMsg("");
    try {
      await apiFetch(`/api/admin/customers/${encodeURIComponent(id)}/role`, { method: "PATCH", json: { role } });
      reload();
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : "역할을 바꾸지 못했어요.");
    }
  }

  const roleCell = (r: Row) =>
    canRole && r.role !== "viewer" ? (
      <select value={r.role} onChange={(e) => void setRole(r.id, e.target.value)} aria-label={`${r.name} 역할`} className="h-8 rounded-lg border border-line-strong bg-surface px-2 text-[13px]">
        <option value="user">고객</option>
        <option value="admin">관리자</option>
      </select>
    ) : (
      <span className="text-[13px]">{ROLE_LABEL[r.role] ?? r.role}</span>
    );

  return (
    <>
      <PageTitle title="고객" />
      <form role="search" onSubmit={(e) => { e.preventDefault(); go({ q: draft.trim() || undefined }); }} className="relative mb-4 w-full sm:w-72">
        <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input type="search" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="이름·이메일" aria-label="고객 검색" className="h-10 w-full rounded-full border border-line-strong bg-surface pl-10 pr-4 text-[16px] focus:border-fg" />
      </form>
      {msg && <p role="alert" className="mb-3 text-danger">{msg}</p>}
      {error && <p role="alert" className="text-danger">{error}</p>}
      {!data ? (
        <div className="h-96 animate-pulse rounded-[20px] bg-surface-2" aria-hidden="true" />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-[18px] border border-line bg-surface md:block">
            <table className="w-full text-[14px]">
              <caption className="sr-only">고객 목록 (결제액 많은 순)</caption>
              <thead className="bg-surface-2 text-left text-[13px] text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">고객</th>
                  <th scope="col" className="px-4 py-3 font-medium">역할</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">결제</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">결제액</th>
                  <th scope="col" className="px-4 py-3 font-medium">마지막 주문</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.items.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3"><span className="block font-medium">{r.name}</span><span className="block text-[12px] text-muted">{r.email}</span></td>
                    <td className="px-4 py-3">{roleCell(r)}</td>
                    <td className="tabular px-4 py-3 text-right">{r.orderCount}건</td>
                    <td className="tabular px-4 py-3 text-right">{formatWon(r.spent)}</td>
                    <td className="tabular px-4 py-3 text-muted">{r.lastOrderAt ? fmtDate(r.lastOrderAt) : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-2 md:hidden">
            {data.items.map((r) => (
              <li key={r.id} className="rounded-[16px] border border-line bg-surface px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0"><span className="block font-medium">{r.name}</span><span className="block truncate text-[12px] text-muted">{r.email}</span></span>
                  {roleCell(r)}
                </div>
                <p className="tabular mt-1.5 text-[13px] text-muted">결제 {r.orderCount}건 · <span className="font-semibold text-fg">{formatWon(r.spent)}</span>{r.lastOrderAt && ` · 마지막 ${fmtDate(r.lastOrderAt)}`}</p>
              </li>
            ))}
          </ul>
          <Pager page={data.page} pageCount={data.pageCount} total={data.total} onPage={(p) => go({ page: String(p) })} />
        </>
      )}
    </>
  );
}

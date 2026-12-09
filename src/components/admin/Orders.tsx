"use client";

import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formatWon } from "@/lib/format";
import { ORDER_STATUS_LABEL } from "@/lib/order-status";
import { ApiError, apiFetch } from "@/kit/validation/client";
import { useAdmin } from "./AdminShell";
import { fmtDateTime, PageTitle, Pager, StatusBadge, useAdminData } from "./ui";

interface Row { orderNumber: string; orderName: string; status: string; amount: number; method: string | null; createdAt: string; customer: string }
interface Page { items: Row[]; total: number; page: number; pageCount: number }
const STATUSES = ["PAID", "PENDING", "CANCELED", "FAILED", "EXPIRED"] as const;

/** 목록 상태(상태·검색·정렬·페이지)는 URL에 둔다 → 새로고침·뒤로 가기·링크 공유가 그대로 동작 */
export function Orders() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const status = params.get("status") ?? "";
  const q = params.get("q") ?? "";
  const sort = params.get("sort") ?? "-createdAt";
  const page = Number(params.get("page") ?? "1") || 1;
  const [draft, setDraft] = useState(q);
  const [open, setOpen] = useState<string | null>(null);

  const qs = new URLSearchParams({ ...(status && { status }), ...(q && { q }), sort, page: String(page) });
  const { data, error, reload } = useAdminData<Page>(`/api/admin/orders?${qs}`);

  function go(next: Record<string, string | undefined>) {
    const u = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) {
      if (v) u.set(k, v);
      else u.delete(k);
    }
    if (!("page" in next)) u.delete("page");
    router.replace(`${pathname}?${u}`, { scroll: false });
  }

  return (
    <>
      <PageTitle title="주문" />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            go({ q: draft.trim() || undefined });
          }}
          className="relative w-full sm:w-72"
        >
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="주문 번호·상품명"
            aria-label="주문 검색"
            className="h-10 w-full rounded-full border border-line-strong bg-surface pl-10 pr-4 text-[16px] focus:border-fg"
          />
        </form>
        <div role="group" aria-label="상태" className="flex flex-wrap gap-1.5">
          {["", ...STATUSES].map((s) => (
            <button
              key={s || "all"}
              type="button"
              aria-pressed={status === s}
              onClick={() => go({ status: s || undefined })}
              className={`h-9 rounded-full px-3 text-[14px] ${status === s ? "bg-fg text-white" : "border border-line bg-surface hover:bg-surface-2"}`}
            >
              {s ? ORDER_STATUS_LABEL[s] : "전체"}
            </button>
          ))}
        </div>
        <label className="ml-auto flex items-center gap-2 text-[14px] text-muted">
          정렬
          <select value={sort} onChange={(e) => go({ sort: e.target.value })} className="h-9 rounded-full border border-line-strong bg-surface px-3 text-[14px] text-fg">
            <option value="-createdAt">최신순</option>
            <option value="createdAt">오래된순</option>
            <option value="-amount">금액 높은순</option>
            <option value="amount">금액 낮은순</option>
          </select>
        </label>
      </div>

      {error && <p role="alert" className="text-danger">{error}</p>}
      {!data ? (
        <div className="h-96 animate-pulse rounded-[20px] bg-surface-2" aria-hidden="true" />
      ) : data.items.length === 0 ? (
        <p className="rounded-[18px] border border-dashed border-line-strong px-5 py-14 text-center text-muted">조건에 맞는 주문이 없어요.</p>
      ) : (
        <>
          {/* 넓은 화면: 표 */}
          <div className="hidden overflow-hidden rounded-[18px] border border-line bg-surface md:block">
            <table className="w-full text-[14px]">
              <caption className="sr-only">주문 목록</caption>
              <thead className="bg-surface-2 text-left text-[13px] text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">주문</th>
                  <th scope="col" className="px-4 py-3 font-medium">고객</th>
                  <th scope="col" className="px-4 py-3 font-medium">상태</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">금액</th>
                  <th scope="col" className="px-4 py-3 font-medium">일시</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.items.map((o) => (
                  <tr key={o.orderNumber} className="hover:bg-surface-2/60">
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => setOpen(o.orderNumber)} className="text-left hover:underline">
                        <span className="block font-medium">{o.orderName}</span>
                        <span className="tabular block text-[12px] text-muted">{o.orderNumber}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3">{o.customer}</td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                    <td className="tabular px-4 py-3 text-right">{formatWon(o.amount)}</td>
                    <td className="tabular px-4 py-3 text-muted">{fmtDateTime(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* 휴대폰: 카드 */}
          <ul className="space-y-2 md:hidden">
            {data.items.map((o) => (
              <li key={o.orderNumber}>
                <button type="button" onClick={() => setOpen(o.orderNumber)} className="w-full rounded-[16px] border border-line bg-surface px-4 py-3 text-left">
                  <span className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate font-medium">{o.orderName}</span>
                    <StatusBadge status={o.status} />
                  </span>
                  <span className="mt-1 flex justify-between text-[13px] text-muted">
                    <span>{o.customer} · {fmtDateTime(o.createdAt)}</span>
                    <span className="tabular font-semibold text-fg">{formatWon(o.amount)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <Pager page={data.page} pageCount={data.pageCount} total={data.total} onPage={(p) => go({ page: String(p) })} />
        </>
      )}
      {open && <OrderDrawer orderNumber={open} onClose={() => setOpen(null)} onChanged={reload} />}
    </>
  );
}

interface Detail {
  orderNumber: string; status: string; amount: number; method: string | null; failReason: string | null;
  createdAt: string; paidAt: string | null; canceledAt: string | null;
  customer: { name: string; email: string } | null;
  items: { sku: string; name: string; unitPrice: number; qty: number }[];
  shipping: { name: string; phone: string; address: string; memo: string } | null;
}

function OrderDrawer({ orderNumber, onClose, onChanged }: { orderNumber: string; onClose: () => void; onChanged: () => void }) {
  const me = useAdmin();
  const ref = useRef<HTMLDialogElement>(null);
  const [version, setVersion] = useState(0);
  const { data, error } = useAdminData<Detail>(`/api/admin/orders/${orderNumber}?v=${version}`);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");
  const canCancel = me.permissions.includes("orders:cancel");

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  async function cancel(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    try {
      await apiFetch(`/api/admin/orders/${orderNumber}/cancel`, { method: "POST", json: { reason } });
      setVersion((v) => v + 1);
      onChanged();
    } catch (err) {
      setMsg(err instanceof ApiError ? (err.firstFieldErrors().reason ?? err.message) : "취소하지 못했어요.");
    }
  }

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="order-title" className="drawer">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id="order-title" className="font-semibold">주문 상세</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="닫기" className="grid h-9 w-9 place-items-center rounded-full hover:bg-surface-2">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 text-[14px]">
          {error && <p role="alert" className="text-danger">{error}</p>}
          {!data ? (
            <div className="h-64 animate-pulse rounded-2xl bg-surface-2" aria-hidden="true" />
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <p className="tabular break-all text-muted">{data.orderNumber}</p>
                <StatusBadge status={data.status} />
              </div>
              <p className="tabular mt-2 text-[24px] font-bold">{formatWon(data.amount)}</p>
              <dl className="mt-4 grid grid-cols-[5.5rem_1fr] gap-y-1.5">
                <dt className="text-muted">고객</dt><dd>{data.customer ? `${data.customer.name} (${data.customer.email})` : "-"}</dd>
                <dt className="text-muted">주문</dt><dd>{fmtDateTime(data.createdAt)}</dd>
                <dt className="text-muted">결제</dt><dd>{data.paidAt ? `${fmtDateTime(data.paidAt)} · ${data.method ?? ""}` : "-"}</dd>
                {data.canceledAt && (<><dt className="text-muted">취소</dt><dd>{fmtDateTime(data.canceledAt)}</dd></>)}
                {data.failReason && (<><dt className="text-muted">실패 사유</dt><dd>{data.failReason}</dd></>)}
                {data.shipping && (<><dt className="text-muted">배송지</dt><dd>{data.shipping.name} · {data.shipping.phone}<br />{data.shipping.address}</dd></>)}
              </dl>
              <ul className="mt-5 divide-y divide-line border-y border-line">
                {data.items.map((i) => (
                  <li key={i.sku} className="flex justify-between gap-3 py-2.5">
                    <span className="min-w-0">{i.name} <span className="tabular text-muted">× {i.qty}</span></span>
                    <span className="tabular shrink-0">{formatWon(i.unitPrice * i.qty)}</span>
                  </li>
                ))}
              </ul>

              {data.status === "PAID" && (
                <form onSubmit={cancel} className="mt-6 rounded-2xl border border-line p-4">
                  <label htmlFor="cancel-reason" className="font-medium">주문 취소</label>
                  {!canCancel && <p className="mt-1 text-[13px] text-muted">읽기 전용 데모 관리자는 취소할 수 없어요.</p>}
                  <input
                    id="cancel-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    disabled={!canCancel}
                    placeholder="취소 사유 (예: 고객 요청)"
                    className="mt-2 h-11 w-full rounded-xl border border-line-strong bg-surface px-3 text-[16px] disabled:bg-surface-2"
                  />
                  {msg && <p role="alert" className="mt-2 text-danger">{msg}</p>}
                  <button type="submit" disabled={!canCancel} className="mt-3 h-10 rounded-full border border-danger px-4 text-danger hover:bg-[#fdf1f0] disabled:border-line disabled:text-muted disabled:hover:bg-transparent">
                    결제 취소
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}

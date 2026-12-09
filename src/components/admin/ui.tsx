"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ORDER_STATUS_LABEL } from "@/lib/order-status";
import { apiFetch } from "@/kit/validation/client";

/** 관리자 화면 공통: 데이터 불러오기 (주소가 바뀌면 다시) */
export function useAdminData<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let alive = true;
    apiFetch<T>(url)
      .then((d) => alive && (setData(d), setError("")))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [url, version]);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data, error, reload };
}

export const RANGES = [
  { id: "7d", label: "7일" },
  { id: "30d", label: "30일" },
  { id: "90d", label: "90일" },
  { id: "thisMonth", label: "이번 달" },
] as const;
export type RangeId = (typeof RANGES)[number]["id"];

export function RangeTabs({ value, onChange }: { value: RangeId; onChange: (v: RangeId) => void }) {
  return (
    <div role="group" aria-label="기간" className="flex gap-1 rounded-full bg-surface-2 p-1">
      {RANGES.map((r) => (
        <button
          key={r.id}
          type="button"
          aria-pressed={value === r.id}
          onClick={() => onChange(r.id)}
          className={`h-8 rounded-full px-3 text-[14px] ${value === r.id ? "bg-surface font-semibold shadow-card" : "text-muted hover:text-fg"}`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}

const STATUS_STYLE: Record<string, string> = {
  PAID: "bg-[#e8f5ee] text-ok",
  PENDING: "bg-surface-2 text-muted",
  CANCELED: "bg-[#fdf1f0] text-danger",
  FAILED: "bg-[#fdf1f0] text-danger",
  EXPIRED: "bg-surface-2 text-muted",
};
export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium ${STATUS_STYLE[status] ?? "bg-surface-2"}`}>
      {ORDER_STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function Pager({ page, pageCount, total, onPage }: { page: number; pageCount: number; total: number; onPage: (p: number) => void }) {
  return (
    <nav aria-label="페이지" className="mt-4 flex items-center justify-between text-[14px]">
      <span className="text-muted tabular">총 {total.toLocaleString("ko-KR")}건</span>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="이전 페이지" className="grid h-9 w-9 place-items-center rounded-full border border-line hover:bg-surface-2 disabled:opacity-40">
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
        <span className="tabular" aria-current="page">
          {page} / {pageCount}
        </span>
        <button type="button" onClick={() => onPage(page + 1)} disabled={page >= pageCount} aria-label="다음 페이지" className="grid h-9 w-9 place-items-center rounded-full border border-line hover:bg-surface-2 disabled:opacity-40">
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-[26px] font-bold tracking-tight">{title}</h1>
      {children}
    </div>
  );
}

export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("ko-KR", { month: "short", day: "numeric" });
export const fmtDateTime = (iso: string) => new Date(iso).toLocaleString("ko-KR", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

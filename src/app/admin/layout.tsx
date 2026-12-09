import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { SERVER_MODE } from "@/lib/mode";

export const metadata: Metadata = { title: { default: "관리자", template: "%s · 관리자" }, robots: { index: false, follow: false } };

/** 관리자 화면은 서버 모드에서만 (주문·고객 데이터가 DB에 있어야 함) */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!SERVER_MODE) notFound();
  return <AdminShell>{children}</AdminShell>;
}

import type { Metadata } from "next";
import { Overview } from "@/components/admin/Overview";

export const metadata: Metadata = { title: "개요" };

export default function AdminHome() {
  return <Overview />;
}

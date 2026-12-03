import type { Metadata } from "next";
import { AccountView } from "@/components/account/AccountView";

export const metadata: Metadata = { title: "마이페이지", robots: { index: false } };

export default function AccountPage() {
  return <AccountView />;
}

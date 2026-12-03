"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { useAccount } from "@/store/account";

export function AccountButton() {
  const user = useAccount((s) => s.user);
  const hydrated = useAccount((s) => s.hydrated);
  const loggedIn = hydrated && user !== null;
  return (
    <Link
      href={loggedIn ? "/account" : "/login"}
      aria-label={loggedIn ? `마이페이지 (${user!.nickname})` : "로그인"}
      className="grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-surface-2"
    >
      <UserRound size={20} aria-hidden="true" />
    </Link>
  );
}

"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { useSessionUser } from "./useSessionUser";

export function AccountButton() {
  const { ready, user } = useSessionUser();
  const loggedIn = ready && user !== null;
  return (
    <Link
      href={loggedIn ? "/account" : "/login"}
      aria-label={loggedIn ? `마이페이지 (${user!.name})` : "로그인"}
      className="grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-surface-2"
    >
      <UserRound size={20} aria-hidden="true" />
    </Link>
  );
}

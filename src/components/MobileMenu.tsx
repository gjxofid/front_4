"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";

/** Phone navigation in a native <dialog> (focus trap and Esc for free). Hidden from md up. */
export function MobileMenu({ items }: { items: { href: string; label: string }[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className="-ml-2 grid h-10 w-10 place-items-center rounded-full hover:bg-surface-2 md:hidden"
        aria-label="메뉴 열기"
        aria-haspopup="dialog"
      >
        <Menu size={22} aria-hidden="true" />
      </button>
      <dialog
        ref={ref}
        className="drawer"
        aria-label="메뉴"
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <p className="text-lg font-semibold">메뉴</p>
          <button
            type="button"
            onClick={close}
            className="grid h-10 w-10 place-items-center rounded-full hover:bg-surface-2"
            aria-label="메뉴 닫기"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="주요 메뉴">
          <ul className="px-2 py-2">
            {[{ href: "/products", label: "전체 상품" }, ...items, { href: "/faq", label: "자주 묻는 질문" }, { href: "/account", label: "마이페이지" }].map((n) => (
              <li key={n.href}>
                <Link href={n.href} onClick={close} className="block rounded-xl px-4 py-3.5 text-[17px] hover:bg-surface-2">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </dialog>
    </>
  );
}

import Link from "next/link";
import { Logo } from "./Logo";
import { CartButton } from "./cart/CartButton";

// category links arrive with the list filters
const NAV = [{ href: "/products", label: "전체 상품" }];

export function Header() {
  return (
    <>
      <p className="bg-fg px-4 py-2 text-center text-[13px] text-white">
        포트폴리오용 <strong className="font-semibold">가상 쇼핑몰</strong>입니다. 실제로 주문·결제되지 않습니다.
      </p>
      <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4">
          <Link href="/" aria-label="타건소 홈" className="rounded-md">
            <Logo />
          </Link>
          <nav aria-label="카테고리" className="hidden sm:block">
            <ul className="flex gap-5 text-[15px] text-muted">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} className="rounded-sm transition-colors hover:text-fg">
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto">
            <CartButton />
          </div>
        </div>
      </header>
    </>
  );
}

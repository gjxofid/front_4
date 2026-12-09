import Link from "next/link";
import { Logo } from "./Logo";
import { CartButton } from "./cart/CartButton";
import { MobileMenu } from "./MobileMenu";
import { AccountButton } from "./account/AccountButton";
import { AssistantButton } from "./assistant/AssistantButton";
import { ASSISTANT_ENABLED } from "@/lib/mode";

const NAV = [
  { href: "/products?category=keyboard", label: "키보드" },
  { href: "/products?category=keycaps", label: "키캡" },
  { href: "/products?category=deskmat", label: "데스크 매트" },
  { href: "/products?category=accessory", label: "액세서리" },
];

export function Header() {
  return (
    <>
      <p className="bg-fg px-4 py-2 text-center text-[13px] text-white">
        포트폴리오용 <strong className="font-semibold">가상 쇼핑몰</strong>입니다. 실제로 주문·결제되지 않습니다.
      </p>
      <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 md:gap-6">
          <MobileMenu items={NAV} />
          <Link href="/" aria-label="타건소 홈" className="rounded-md">
            <Logo />
          </Link>
          <nav aria-label="주요 메뉴" className="hidden md:block">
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
          <div className="ml-auto flex items-center gap-1">
            {ASSISTANT_ENABLED && <AssistantButton />}
            <AccountButton />
            <CartButton />
          </div>
        </div>
      </header>
    </>
  );
}

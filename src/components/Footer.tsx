import Link from "next/link";
import { SERVER_MODE } from "@/lib/mode";

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-6xl px-4 py-8 text-[13px] leading-relaxed text-muted">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-semibold text-fg">타건소</p>
          <nav aria-label="바닥글">
            <ul className="flex gap-4">
              <li>
                <Link href="/faq" className="hover:text-fg">
                  자주 묻는 질문
                </Link>
              </li>
              <li>
                <Link href="/account" className="hover:text-fg">
                  마이페이지
                </Link>
              </li>
              {SERVER_MODE && (
                <li>
                  <Link href="/admin" className="hover:text-fg">
                    관리자 화면
                  </Link>
                </li>
              )}
            </ul>
          </nav>
        </div>
        <p className="mt-1">
          프런트엔드 포트폴리오를 위해 만든 가상 쇼핑몰입니다. 상품·브랜드는 모두 지어낸 것이며, 실제 주문·결제·배송은 이루어지지
          않습니다.
        </p>
      </div>
    </footer>
  );
}

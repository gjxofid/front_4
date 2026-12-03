import type { Metadata } from "next";
import Link from "next/link";
import { FREE_SHIPPING_FROM, SHIPPING_FEE } from "@/lib/cart";
import { formatWon } from "@/lib/format";

export const metadata: Metadata = {
  title: "자주 묻는 질문",
  description: "가상 쇼핑몰 타건소의 주문, 배송, 옵션 조합에 관한 질문과 답입니다.",
};

const GROUPS: { title: string; items: { q: string; a: React.ReactNode }[] }[] = [
  {
    title: "이 사이트에 대해",
    items: [
      {
        q: "실제로 주문하거나 결제할 수 있나요?",
        a: "아니요. 프런트엔드 포트폴리오를 위해 만든 가상 쇼핑몰이라 상품·브랜드는 모두 지어낸 것이고, 주문해도 결제나 배송이 이루어지지 않아요.",
      },
      {
        q: "내 정보는 어디에 저장되나요?",
        a: "장바구니, 데모 로그인 닉네임, 찜 목록, 주문 기록은 모두 이 브라우저의 localStorage에만 저장돼요. 서버로 보내지 않으며, 휴대폰 번호는 뒤 4자리만 남겨요. 브라우저 데이터를 지우면 함께 사라져요.",
      },
    ],
  },
  {
    title: "옵션 조합",
    items: [
      {
        q: "재고는 어떻게 계산하나요?",
        a: "조합에 들어간 부품 중 가장 적게 남은 부품을 기준으로 해요. 예를 들어 키캡이 6개, 스위치가 12개 남았다면 그 조합은 6개까지 담을 수 있어요. 품절된 옵션은 고를 수 없어요.",
      },
      {
        q: "옵션을 골랐는데 다른 옵션이 저절로 바뀌었어요.",
        a: "함께 쓸 수 없는 조합을 막기 위해서예요. 로우 프로파일 스위치는 전용 키캡에만 맞아서, 둘 중 하나를 고르면 다른 쪽이 맞는 옵션으로 바뀌고 무엇이 바뀌었는지 알려 드려요.",
      },
    ],
  },
  {
    title: "배송 (예시 정책)",
    items: [
      {
        q: "배송비는 얼마인가요?",
        a: `${formatWon(FREE_SHIPPING_FROM)} 이상이면 무료, 그보다 적으면 ${formatWon(SHIPPING_FEE)}이에요. 장바구니에서 무료 배송까지 남은 금액을 보여 드려요.`,
      },
      {
        q: "한 상품을 몇 개까지 담을 수 있나요?",
        a: "같은 조합은 재고 안에서 최대 10개까지 담을 수 있어요.",
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-[28px] font-bold tracking-tight">자주 묻는 질문</h1>
      {GROUPS.map((g) => (
        <section key={g.title} aria-labelledby={`faq-${g.title}`} className="mt-10">
          <h2 id={`faq-${g.title}`} className="text-lg font-semibold">
            {g.title}
          </h2>
          <div className="mt-3 divide-y divide-line border-y border-line">
            {g.items.map((item) => (
              <details key={item.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span aria-hidden="true" className="shrink-0 text-xl text-muted transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="pb-5 leading-relaxed text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
      <p className="mt-10 text-muted">
        더 궁금한 점은{" "}
        <Link href="/products" className="text-fg underline">
          상품 페이지
        </Link>
        에서 직접 조합해 보면서 확인해 보세요.
      </p>
    </div>
  );
}

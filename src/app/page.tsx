import { ArrowRight, Boxes, Layers, Truck } from "lucide-react";
import Link from "next/link";
import { HeroKeyboard } from "@/components/home/HeroKeyboard";
import { Reveal } from "@/components/home/Reveal";
import { ProductPreview } from "@/components/preview/ProductPreview";
import { getProduct } from "@/data/products";
import { FREE_SHIPPING_FROM } from "@/lib/cart";
import { formatWon } from "@/lib/format";
import type { Product, Selection } from "@/lib/types";

const keycaps = getProduct("pbt-keycap-set")!;
const mat = getProduct("felt-deskmat")!;
const cable = getProduct("coiled-cable")!;
const tgOne = getProduct("tg-one")!;
// "배열 3가지 × 스위치 5가지 × …" straight from the catalogue, so it can't go stale
const combos = tgOne.optionGroups.map((g) => `${g.label.replace(" 색상", "")} ${g.choices.length}가지`).join(" × ");

const CATEGORY_TILES: { p: Product; sel: Selection; label: string; href: string }[] = [
  { p: keycaps, sel: { keycap: "ink-orange" }, label: "키캡", href: "/products?category=keycaps" },
  { p: mat, sel: { size: "m", color: "oat" }, label: "데스크 매트", href: "/products?category=deskmat" },
  { p: cable, sel: { color: "orange" }, label: "액세서리", href: "/products?category=accessory" },
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="grid items-center gap-10 py-6 sm:py-10 lg:grid-cols-[1fr_1.15fr] lg:gap-14">
        <div>
          <p className="text-[14px] font-semibold text-accent">직접 조합하는 키보드</p>
          <h1 className="mt-3 text-[36px] font-bold leading-[1.12] tracking-tight sm:text-[52px]">
            손에 맞는 한 대를,
            <br />
            고르는 동안 바로 보면서.
          </h1>
          <p className="mt-5 max-w-md text-[17px] leading-relaxed text-muted">
            배열·스위치·키캡·하우징을 바꾸면 가격과 재고, 미리보기가 그 자리에서 바뀝니다.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/products/tg-one"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-accent px-6 font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              TG-One 조합해 보기 <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link
              href="/products"
              className="inline-flex h-12 items-center rounded-full border border-line-strong px-6 font-medium transition-colors hover:bg-surface-2"
            >
              전체 상품
            </Link>
          </div>
        </div>
        <HeroKeyboard />
      </section>

      {/* Bento */}
      <section aria-labelledby="why" className="mt-16 sm:mt-24">
        <Reveal>
          <h2 id="why" className="text-[26px] font-bold tracking-tight sm:text-[32px]">
            고르는 과정이 곧 미리보기
          </h2>
        </Reveal>

        <div className="mt-8 grid gap-4 md:grid-cols-4 md:grid-rows-[auto_auto_auto]">
          <Reveal className="md:col-span-2 md:row-span-2">
            <Link
              href="/products/tg-one"
              className="group flex h-full flex-col rounded-[24px] border border-line bg-surface p-6 transition-shadow hover:shadow-card sm:p-8"
            >
              <p className="text-[14px] font-semibold text-accent">TG-One</p>
              <h3 className="mt-2 text-[22px] font-bold leading-snug">
                {combos}
              </h3>
              <p className="mt-2 text-muted">어떤 조합이든 그리는 즉시 보여 드려요.</p>
              <div className="mt-auto pt-8">
                <ProductPreview decorative
                  product={tgOne}
                  selection={{ layout: "tkl", switch: "brown-tactile", keycap: "cream-olive", housing: "sand" }}
                  className="w-full transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                />
              </div>
            </Link>
          </Reveal>

          <Reveal delay={0.05} className="md:col-span-2">
            <div className="flex h-full gap-5 rounded-[24px] bg-fg p-6 text-white sm:p-8">
              <Boxes size={26} aria-hidden="true" className="mt-1 shrink-0 text-[#f59e6b]" />
              <div>
                <h3 className="text-[19px] font-bold">재고는 부품 단위로 계산해요</h3>
                <p className="mt-2 leading-relaxed text-white/75">
                  키캡이 6개, 스위치가 12개 남았다면 그 조합은 6개까지. 담을 수 없는 조합은 처음부터 고를 수 없어요.
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="flex h-full flex-col rounded-[24px] bg-accent-soft p-6">
              <Layers size={24} aria-hidden="true" className="text-accent" />
              <h3 className="mt-4 font-bold leading-snug">맞지 않는 옵션은 알아서 맞춰요</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">
                로우 프로파일 스위치를 고르면 전용 키캡으로 바뀌고, 무엇이 바뀌었는지 알려 드려요.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="flex h-full flex-col rounded-[24px] border border-line bg-surface p-6">
              <Truck size={24} aria-hidden="true" />
              <h3 className="mt-4 font-bold leading-snug">{formatWon(FREE_SHIPPING_FROM)} 이상 무료 배송</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">장바구니에서 무료 배송까지 남은 금액을 보여 드려요.</p>
            </div>
          </Reveal>

          {CATEGORY_TILES.map((c, i) => (
            <Reveal key={c.label} delay={0.05 * i} className={i === 0 ? "md:col-span-2" : ""}>
              <Link
                href={c.href}
                className="group flex h-full flex-col rounded-[24px] border border-line bg-surface p-6 transition-shadow hover:shadow-card"
              >
                <h3 className="flex items-center justify-between font-bold">
                  {c.label}
                  <ArrowRight
                    size={18}
                    aria-hidden="true"
                    className="text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-fg"
                  />
                </h3>
                <div className="mt-5 grid flex-1 place-items-center rounded-[16px] bg-surface-2 p-5">
                  <ProductPreview decorative product={c.p} selection={c.sel} className="w-full max-w-[420px]" />
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}

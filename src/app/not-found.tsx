import Link from "next/link";

const KEYS = ["4", "0", "4"];

export default function NotFound() {
  return (
    <div className="flex flex-col items-center py-12 text-center sm:py-20">
      <div aria-hidden="true" className="flex gap-3">
        {KEYS.map((k, i) => (
          <span
            key={i}
            className="grid h-20 w-20 place-items-center rounded-2xl border-b-[6px] border-[#b9bcc2] bg-[#f3f1ec] text-[34px] font-bold text-[#2b2d31] shadow-card sm:h-24 sm:w-24"
          >
            {k}
          </span>
        ))}
      </div>
      <h1 className="mt-10 text-[26px] font-bold tracking-tight">페이지를 찾을 수 없어요</h1>
      <p className="mt-2 text-muted">주소가 바뀌었거나 없는 페이지예요. 키를 잘못 누르셨나 봐요.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="inline-flex h-12 items-center rounded-full bg-fg px-6 font-medium text-white hover:bg-fg/85">
          홈으로
        </Link>
        <Link
          href="/products"
          className="inline-flex h-12 items-center rounded-full border border-line-strong px-6 font-medium hover:bg-surface-2"
        >
          전체 상품
        </Link>
      </div>
    </div>
  );
}

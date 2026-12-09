"use client";

import { loadTossPayments, type TossPaymentsWidgets } from "@tosspayments/tosspayments-sdk";
import { AlertCircle, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formatWon } from "@/lib/format";
import type { ServerOrder } from "@/lib/order-status";
import { apiFetch } from "@/kit/validation/client";

const CLIENT_KEY = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY ?? "";

type Info = { order: ServerOrder; customerKey: string; customerEmail?: string; customerName: string };

/**
 * 결제 단계: 서버에 저장된 주문 금액으로 토스페이먼츠 결제위젯을 띄운다.
 * 카드 번호 등은 토스 화면이 받고, 이 사이트는 받지 않는다.
 */
export function PayStep() {
  const orderNumber = useSearchParams().get("order") ?? "";
  const [info, setInfo] = useState<Info | null>(null);
  // 설정·주소 문제는 렌더링 중에 바로 알 수 있으므로 상태로 두지 않는다
  const setupError = !orderNumber ? "주문 번호가 없어요." : !CLIENT_KEY ? "결제 설정이 없어요. (NEXT_PUBLIC_TOSS_CLIENT_KEY)" : "";
  const [runtimeError, setError] = useState("");
  const error = setupError || runtimeError;
  const [ready, setReady] = useState(false);
  const [paying, setPaying] = useState(false);
  const widgetsRef = useRef<TossPaymentsWidgets | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!orderNumber) return;
    apiFetch<Info>(`/api/orders/${encodeURIComponent(orderNumber)}`)
      .then(setInfo)
      .catch((e: Error) => setError(e.message));
  }, [orderNumber]);

  useEffect(() => {
    if (!info || info.order.status !== "PENDING" || started.current || !CLIENT_KEY) return;
    started.current = true; // 개발 모드의 effect 두 번 실행에 위젯을 두 번 그리지 않게
    (async () => {
      try {
        const toss = await loadTossPayments(CLIENT_KEY);
        const widgets = toss.widgets({ customerKey: info.customerKey });
        await widgets.setAmount({ currency: "KRW", value: info.order.amount });
        await Promise.all([
          widgets.renderPaymentMethods({ selector: "#payment-method", variantKey: "DEFAULT" }),
          widgets.renderAgreement({ selector: "#agreement", variantKey: "AGREEMENT" }),
        ]);
        widgetsRef.current = widgets;
        setReady(true);
      } catch (e) {
        setError(`결제 화면을 불러오지 못했어요. ${(e as Error).message ?? ""}`);
      }
    })();
  }, [info]);

  async function pay() {
    if (!widgetsRef.current || !info) return;
    setPaying(true);
    setError("");
    try {
      await widgetsRef.current.requestPayment({
        orderId: info.order.orderNumber,
        orderName: info.order.orderName,
        successUrl: `${window.location.origin}/checkout/success`,
        failUrl: `${window.location.origin}/checkout/fail`,
        customerName: info.customerName,
        ...(info.customerEmail ? { customerEmail: info.customerEmail } : {}),
      });
    } catch (e) {
      setPaying(false);
      // 사용자가 결제창을 닫은 경우는 오류로 보여주지 않는다
      const code = (e as { code?: string }).code;
      if (code !== "USER_CANCEL") setError((e as Error).message || "결제를 시작하지 못했어요.");
    }
  }

  if (error && !info) {
    return (
      <div role="alert" className="rounded-[20px] border border-danger/30 bg-[#fdf1f0] px-6 py-10 text-center">
        <p className="font-semibold text-danger">{error}</p>
        <Link href="/account" className="mt-4 inline-block underline">
          주문 내역으로
        </Link>
      </div>
    );
  }
  if (!info) return <div className="h-64 animate-pulse rounded-[20px] bg-surface-2" aria-hidden="true" />;

  if (info.order.status !== "PENDING") {
    return (
      <div className="rounded-[20px] border border-line bg-surface px-6 py-10 text-center">
        <p className="font-semibold">이미 처리된 주문이에요.</p>
        <Link href={`/orders/complete?order=${info.order.orderNumber}`} className="mt-4 inline-block underline">
          주문 보기
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-start gap-3 rounded-2xl bg-accent-soft px-5 py-4 text-[14px]">
        <ShieldCheck size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
        <p>
          <strong className="font-semibold">테스트 결제</strong>예요. 카드 정보를 넣어도 실제로 돈이 나가지 않아요. 결제 화면은 토스페이먼츠가
          제공하고, 이 사이트는 카드 정보를 받지 않아요.
        </p>
      </div>

      <section aria-label="주문 요약" className="mt-6 flex items-center justify-between rounded-[20px] border border-line bg-surface px-6 py-5">
        <div>
          <p className="tabular text-[13px] text-muted">{info.order.orderNumber}</p>
          <p className="font-medium">{info.order.orderName}</p>
        </div>
        <p className="tabular text-xl font-bold">{formatWon(info.order.amount)}</p>
      </section>

      {/* 토스 결제위젯이 그려지는 자리 */}
      {/* the widget pads itself, so on phones it runs edge to edge instead of adding our padding on top */}
      <div id="payment-method" className="-mx-4 mt-6 sm:mx-0" />
      <div id="agreement" className="-mx-4 sm:mx-0" />
      {!ready && !error && <div className="mt-6 h-64 animate-pulse rounded-[20px] bg-surface-2" aria-hidden="true" />}

      {error && (
        <p role="alert" className="mt-4 flex items-center gap-2 text-[14px] text-danger">
          <AlertCircle size={16} aria-hidden="true" /> {error}
        </p>
      )}

      <button
        type="button"
        onClick={pay}
        disabled={!ready || paying}
        className="mt-6 h-12 w-full rounded-full bg-accent font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
      >
        <span className="tabular">{formatWon(info.order.amount)}</span> {paying ? "결제창 여는 중…" : "테스트 결제하기"}
      </button>
    </div>
  );
}

"use client";

import { AlertCircle, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { getProduct } from "@/data/products";
import { cartTotals } from "@/lib/cart";
import { formatWon } from "@/lib/format";
import {
  EMPTY_FORM,
  MEMO_MAX,
  type OrderErrors,
  type OrderForm,
  PAYMENT_METHODS,
  type PaymentMethod,
  SAMPLE_FORM,
  formatPhone,
  placeOrder,
  validateOrder,
} from "@/lib/order";
import { describeSelection, unitPrice } from "@/lib/pricing";
import { SERVER_MODE } from "@/lib/mode";
import { ApiError, apiFetch } from "@/kit/validation/client";
import { useCart } from "@/store/cart";
import { useSessionUser } from "../account/useSessionUser";
import { useOrders } from "@/store/orders";
import { Totals } from "../cart/Totals";

const FIELD_LABELS: Record<keyof OrderForm, string> = {
  name: "이름",
  phone: "휴대폰 번호",
  address1: "주소",
  address2: "상세 주소",
  memo: "배송 메모",
  payment: "결제 수단",
  agree: "가상 주문 동의",
};

const PAYMENT_NOTES: Record<PaymentMethod, string> = {
  card: "카드 번호는 받지 않아요",
  transfer: "계좌 정보는 받지 않아요",
  easy: "외부 결제 화면으로 이동하지 않아요",
};

export function CheckoutForm() {
  const router = useRouter();
  const lines = useCart((s) => s.lines);
  const hydrated = useCart((s) => s.hydrated);
  const clearCart = useCart((s) => s.clear);
  const addOrder = useOrders((s) => s.add);

  const session = useSessionUser();
  // 서버 모드에서는 결제 수단을 토스 결제 화면에서 고르므로 미리 채워 둔다
  const [form, setForm] = useState<OrderForm>(SERVER_MODE ? { ...EMPTY_FORM, payment: "card" } : EMPTY_FORM);
  const [errors, setErrors] = useState<OrderErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [problem, setProblem] = useState<"stock" | "server" | null>(null);
  const [serverMessage, setServerMessage] = useState("");
  const [placing, setPlacing] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const totals = cartTotals(lines, getProduct);

  function update<K extends keyof OrderForm>(key: K, value: OrderForm[K]) {
    const next = { ...form, [key]: value };
    setForm(next);
    // after the first submit, errors follow the input as it is fixed
    if (submitted) setErrors(validateOrder(next));
  }

  async function submitServer() {
    const v = validateOrder(form);
    if (Object.keys(v).length > 0) {
      setErrors(v);
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setPlacing(true);
    try {
      const shipping = { name: form.name, phone: form.phone, address1: form.address1, address2: form.address2, memo: form.memo, agree: form.agree };
      const created = await apiFetch<{ orderNumber: string }>("/api/orders", {
        method: "POST",
        json: { lines: lines.map(({ slug, selection, qty }) => ({ slug, selection, qty })), shipping },
      });
      router.push(`/checkout/pay?order=${created.orderNumber}`);
    } catch (err) {
      setPlacing(false);
      if (err instanceof ApiError && err.code === "VALIDATION_FAILED") setErrors(err.firstFieldErrors() as OrderErrors);
      else if (err instanceof ApiError && err.code === "CONFLICT") setProblem("stock");
      else {
        setProblem("server");
        setServerMessage(err instanceof Error ? err.message : "주문을 만들지 못했어요.");
      }
      requestAnimationFrame(() => summaryRef.current?.focus());
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setProblem(null);
    if (SERVER_MODE) {
      void submitServer();
      return;
    }
    const result = placeOrder(lines, getProduct, form, new Date());
    if (result.ok) {
      setPlacing(true);
      addOrder(result.order);
      router.replace(`/orders/complete?id=${result.order.id}`);
      clearCart();
      return;
    }
    if (result.reason === "invalid") setErrors(result.errors);
    if (result.reason === "stock") setProblem("stock");
    // move focus to the summary so keyboard and screen reader users hear what's wrong
    requestAnimationFrame(() => summaryRef.current?.focus());
  }

  if (!hydrated || placing || !session.ready) {
    return (
      <p role="status" className="rounded-[20px] bg-surface-2 px-6 py-16 text-center text-muted">
        {placing ? "주문을 처리하고 있어요…" : "불러오는 중…"}
      </p>
    );
  }

  if (SERVER_MODE && !session.user && lines.length > 0) {
    return (
      <div className="flex flex-col items-center rounded-[20px] border border-line bg-surface px-6 py-16 text-center">
        <p className="font-medium">주문하려면 로그인해 주세요</p>
        <p className="mt-1 text-[14px] text-muted">가입 없이 데모 계정으로도 바로 체험할 수 있어요. 장바구니는 그대로 남아 있어요.</p>
        <Link href="/login?next=/checkout" className="mt-5 rounded-full bg-fg px-5 py-2.5 text-[15px] text-white hover:bg-fg/85">
          로그인하고 계속하기
        </Link>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-[20px] border border-dashed border-line-strong px-6 py-20 text-center">
        <p className="font-medium">주문할 상품이 없어요</p>
        <Link href="/products" className="mt-5 rounded-full bg-fg px-5 py-2.5 text-[15px] text-white hover:bg-fg/85">
          상품 보러 가기
        </Link>
      </div>
    );
  }

  const errorKeys = (Object.keys(errors) as (keyof OrderForm)[]).filter((k) => errors[k]);

  return (
    <form onSubmit={submit} noValidate className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-accent-soft px-5 py-4">
          <p className="text-[14px]">
            {SERVER_MODE ? "토스페이먼츠 테스트 결제예요. 실제로 돈이 나가지 않아요." : "포트폴리오용 가상 주문이에요."}{" "}
            <span className="text-muted">아무 정보나 넣어도 괜찮아요.</span>
          </p>
          <button
            type="button"
            onClick={() => {
              setForm(SAMPLE_FORM);
              if (submitted) setErrors({});
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-[14px] font-medium shadow-card hover:bg-surface-2"
          >
            <Sparkles size={15} aria-hidden="true" /> 예시 정보로 채우기
          </button>
        </div>

        {(errorKeys.length > 0 || problem) && (
          <div
            ref={summaryRef}
            tabIndex={-1}
            role="alert"
            className="rounded-2xl border border-danger/30 bg-[#fdf1f0] px-5 py-4 text-[14px] outline-none focus-visible:ring-2 focus-visible:ring-danger"
          >
            <p className="flex items-center gap-2 font-semibold text-danger">
              <AlertCircle size={18} aria-hidden="true" />
              {problem === "stock"
                ? "재고가 바뀌어 주문할 수 없는 상품이 있어요"
                : problem === "server"
                  ? serverMessage
                  : `${errorKeys.length}개 항목을 확인해 주세요`}
            </p>
            {problem === "server" ? null : problem === "stock" ? (
              <Link href="/cart" className="mt-2 inline-block underline">
                장바구니에서 수량 확인하기
              </Link>
            ) : (
              <ul className="mt-2 list-inside list-disc space-y-0.5">
                {errorKeys.map((k) => (
                  <li key={k}>
                    <a href={`#field-${k}`} className="underline">
                      {FIELD_LABELS[k]}
                    </a>
                    : {errors[k]}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <fieldset className="space-y-4">
          <legend className="mb-4 text-lg font-semibold">받는 분</legend>
          <Field id="name" label={FIELD_LABELS.name} error={errors.name}>
            {(p) => (
              <input {...p} autoComplete="name" value={form.name} onChange={(e) => update("name", e.target.value)} />
            )}
          </Field>
          <Field id="phone" label={FIELD_LABELS.phone} error={errors.phone} hint="숫자만 입력해도 돼요">
            {(p) => (
              <input
                {...p}
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="010-1234-5678"
                value={form.phone}
                onChange={(e) => update("phone", formatPhoneLoose(e.target.value))}
              />
            )}
          </Field>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="mb-4 text-lg font-semibold">배송지</legend>
          <Field id="address1" label={FIELD_LABELS.address1} error={errors.address1}>
            {(p) => (
              <input
                {...p}
                autoComplete="address-line1"
                value={form.address1}
                onChange={(e) => update("address1", e.target.value)}
              />
            )}
          </Field>
          <Field id="address2" label={FIELD_LABELS.address2} optional>
            {(p) => (
              <input
                {...p}
                autoComplete="address-line2"
                value={form.address2}
                onChange={(e) => update("address2", e.target.value)}
              />
            )}
          </Field>
          <Field
            id="memo"
            label={FIELD_LABELS.memo}
            optional
            error={errors.memo}
            hint={`${form.memo.length}/${MEMO_MAX}자`}
          >
            {(p) => <input {...p} value={form.memo} onChange={(e) => update("memo", e.target.value)} />}
          </Field>
        </fieldset>

        {!SERVER_MODE && (
        <fieldset id="field-payment" aria-describedby={errors.payment ? "payment-error" : undefined}>
          <legend className="mb-4 text-lg font-semibold">결제 수단</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {(Object.keys(PAYMENT_METHODS) as PaymentMethod[]).map((m) => (
              <label
                key={m}
                className={`cursor-pointer rounded-xl border px-4 py-3 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-fg ${
                  form.payment === m ? "border-fg bg-surface shadow-card" : "border-line bg-surface hover:border-line-strong"
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  value={m}
                  checked={form.payment === m}
                  onChange={() => update("payment", m)}
                  className="sr-only"
                />
                <span className="block font-medium">{PAYMENT_METHODS[m]} (가상)</span>
                <span className="mt-0.5 block text-[13px] text-muted">{PAYMENT_NOTES[m]}</span>
              </label>
            ))}
          </div>
          {errors.payment && (
            <p id="payment-error" className="mt-2 text-[13px] text-danger">
              {errors.payment}
            </p>
          )}
        </fieldset>
        )}

        <div id="field-agree">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={form.agree}
              onChange={(e) => update("agree", e.target.checked)}
              aria-invalid={errors.agree ? true : undefined}
              aria-describedby={errors.agree ? "agree-error" : undefined}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]"
            />
            <span className="text-[15px]">
              {SERVER_MODE ? (
                <>
                  실제 상품이 배송되지 않고, 결제는 <strong className="font-semibold">테스트 결제</strong>라 돈이 나가지 않는다는 것을 확인했어요.
                </>
              ) : (
                <>
                  실제 상품이 배송되거나 결제되지 않는 <strong className="font-semibold">가상 주문</strong>이라는 것을 확인했어요.
                </>
              )}
            </span>
          </label>
          {errors.agree && (
            <p id="agree-error" className="ml-8 mt-1 text-[13px] text-danger">
              {errors.agree}
            </p>
          )}
        </div>
      </div>

      <aside aria-label="주문 상품" className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-[20px] border border-line bg-surface p-6">
          <h2 className="font-semibold">
            주문 상품 <span className="tabular text-muted">{totals.count}</span>
          </h2>
          <ul className="mt-3 space-y-3 border-b border-line pb-4">
            {lines.map((l) => {
              const p = getProduct(l.slug);
              if (!p) return null;
              return (
                <li key={l.key} className="flex justify-between gap-3 text-[14px]">
                  <span className="min-w-0">
                    <span className="block font-medium">
                      {p.name} <span className="tabular text-muted">× {l.qty}</span>
                    </span>
                    <span className="block text-[13px] text-muted">{describeSelection(p, l.selection)}</span>
                  </span>
                  <span className="tabular shrink-0">{formatWon(unitPrice(p, l.selection) * l.qty)}</span>
                </li>
              );
            })}
          </ul>
          <div className="mt-4">
            <Totals totals={totals} showFreeShippingHint={false} />
          </div>
          <button
            type="submit"
            className="mt-5 h-12 w-full rounded-full bg-accent font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            <span className="tabular">{formatWon(totals.total)}</span> {SERVER_MODE ? "결제하러 가기" : "가상 결제하기"}
          </button>
          <Link href="/cart" className="mt-3 block text-center text-[14px] text-muted hover:text-fg">
            장바구니로 돌아가기
          </Link>
        </div>
      </aside>
    </form>
  );
}

/** Formats digits as a phone number but lets people type freely in between. */
function formatPhoneLoose(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 0) return "";
  if (!digits.startsWith("01")) return raw.slice(0, 13);
  return formatPhone(digits);
}

interface FieldProps {
  id: keyof OrderForm;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: (p: {
    id: string;
    name: string;
    "aria-invalid"?: true;
    "aria-describedby"?: string;
    className: string;
  }) => React.ReactNode;
}

function Field({ id, label, error, hint, optional, children }: FieldProps) {
  const uid = useId();
  const hintId = hint && !error ? `${uid}-hint` : undefined;
  const errorId = error ? `${uid}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={`field-${id}`} className="mb-1.5 flex items-baseline gap-2 text-[14px] font-medium">
        {label}
        {optional && <span className="font-normal text-muted">(선택)</span>}
      </label>
      {children({
        id: `field-${id}`,
        name: id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
        className: `h-12 w-full rounded-xl border bg-surface px-4 text-[16px] placeholder:text-muted/70 ${
          error ? "border-danger" : "border-line-strong focus:border-fg"
        }`,
      })}
      {error && (
        <p id={errorId} className="mt-1.5 text-[13px] text-danger">
          {error}
        </p>
      )}
      {hintId && (
        <p id={hintId} className="mt-1.5 text-[13px] text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

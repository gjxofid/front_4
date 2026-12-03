import { type CartLine, type CartTotals, cartTotals, maxQty } from "./cart";
import { describeSelection, isComplete, unitPrice } from "./pricing";
import type { Product, Selection } from "./types";

/**
 * Fictional checkout. Payment is only a choice of method: no card numbers,
 * bank accounts or other payment details are ever asked for.
 */
export const PAYMENT_METHODS = {
  card: "신용·체크카드",
  transfer: "계좌이체",
  easy: "간편결제",
} as const;
export type PaymentMethod = keyof typeof PAYMENT_METHODS;

export interface OrderForm {
  name: string;
  phone: string;
  address1: string;
  address2: string;
  memo: string;
  payment: PaymentMethod | "";
  /** "I understand this is a demo and nothing is charged" */
  agree: boolean;
}

export const EMPTY_FORM: OrderForm = {
  name: "",
  phone: "",
  address1: "",
  address2: "",
  memo: "",
  payment: "",
  agree: false,
};

/** Fictional details for the "fill with sample data" button. */
export const SAMPLE_FORM: OrderForm = {
  name: "김타건",
  phone: "010-1234-5678",
  address1: "서울특별시 가상구 키보드로 87",
  address2: "101동 1004호",
  memo: "문 앞에 놓아 주세요",
  payment: "card",
  agree: true,
};

export type OrderErrors = Partial<Record<keyof OrderForm, string>>;

const PHONE = /^01[016789]-?\d{3,4}-?\d{4}$/;
export const MEMO_MAX = 50;

export function validateOrder(form: OrderForm): OrderErrors {
  const errors: OrderErrors = {};
  const name = form.name.trim();
  if (name.length < 2 || name.length > 20) errors.name = "받는 분 이름을 2~20자로 적어 주세요.";
  if (!PHONE.test(form.phone.trim())) errors.phone = "휴대폰 번호를 010-1234-5678 형식으로 적어 주세요.";
  if (form.address1.trim().length < 5) errors.address1 = "주소를 5자 이상 적어 주세요.";
  if (form.memo.length > MEMO_MAX) errors.memo = `배송 메모는 ${MEMO_MAX}자까지 적을 수 있어요.`;
  if (!Object.hasOwn(PAYMENT_METHODS, form.payment)) {
    errors.payment = "결제 수단을 골라 주세요.";
  }
  if (!form.agree) errors.agree = "가상 주문이라는 안내에 동의해 주세요.";
  return errors;
}

/** "01012345678" → "010-1234-5678" (10- or 11-digit mobile numbers) */
export function formatPhone(raw: string): string {
  const d = raw.replace(/\D/g, "").slice(0, 11);
  if (d.length < 4) return d;
  if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`;
  const mid = d.length === 11 ? 4 : 3;
  return `${d.slice(0, 3)}-${d.slice(3, 3 + mid)}-${d.slice(3 + mid)}`;
}

/** Only the last four digits are kept with a saved order. */
export function maskPhone(phone: string): string {
  const d = phone.replace(/\D/g, "");
  return `${d.slice(0, 3)}-****-${d.slice(-4)}`;
}

export interface OrderItem {
  slug: string;
  name: string;
  selection: Selection;
  /** "75% · 크림 리니어 · …" at the time of ordering */
  summary: string;
  unitPrice: number;
  qty: number;
}

export interface Order {
  id: string;
  createdAt: string;
  items: OrderItem[];
  totals: CartTotals;
  shipping: { name: string; phone: string; address: string; memo: string };
  payment: PaymentMethod;
}

export type PlaceResult =
  | { ok: true; order: Order }
  | { ok: false; reason: "invalid"; errors: OrderErrors }
  | { ok: false; reason: "empty" }
  | { ok: false; reason: "stock"; slugs: string[] };

/** "TG-261203-4F7K" */
export function orderId(now: Date, random: () => number = Math.random): string {
  const yymmdd = [now.getFullYear() % 100, now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("");
  const alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0/O, 1/I/L
  const tail = Array.from({ length: 4 }, () => alphabet[Math.floor(random() * alphabet.length)]).join("");
  return `TG-${yymmdd}-${tail}`;
}

/**
 * Turn the cart into an order. Prices are copied into the order (an order keeps
 * the price it was placed at), and every line is checked against stock again.
 */
export function placeOrder(
  lines: CartLine[],
  getProduct: (slug: string) => Product | undefined,
  form: OrderForm,
  now: Date,
  random?: () => number,
): PlaceResult {
  const errors = validateOrder(form);
  if (Object.keys(errors).length > 0) return { ok: false, reason: "invalid", errors };

  const known = lines.filter((l) => getProduct(l.slug));
  if (known.length === 0) return { ok: false, reason: "empty" };

  const short = known.filter((l) => {
    const p = getProduct(l.slug)!;
    return !isComplete(p, l.selection) || l.qty < 1 || l.qty > maxQty(p, l.selection);
  });
  if (short.length > 0) return { ok: false, reason: "stock", slugs: short.map((l) => l.slug) };

  const items: OrderItem[] = known.map((l) => {
    const p = getProduct(l.slug)!;
    return {
      slug: p.slug,
      name: p.name,
      selection: { ...l.selection },
      summary: describeSelection(p, l.selection),
      unitPrice: unitPrice(p, l.selection),
      qty: l.qty,
    };
  });

  return {
    ok: true,
    order: {
      id: orderId(now, random),
      createdAt: now.toISOString(),
      items,
      totals: cartTotals(known, getProduct),
      shipping: {
        name: form.name.trim(),
        phone: maskPhone(form.phone),
        address: `${form.address1.trim()} ${form.address2.trim()}`.trim(),
        memo: form.memo.trim(),
      },
      payment: form.payment as PaymentMethod,
    },
  };
}

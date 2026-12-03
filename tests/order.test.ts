import { describe, expect, it } from "vitest";
import { getProduct } from "@/data/products";
import { addLine } from "@/lib/cart";
import { EMPTY_FORM, SAMPLE_FORM, formatPhone, maskPhone, orderId, placeOrder, validateOrder } from "@/lib/order";
import { defaultSelection } from "@/lib/pricing";

const tgOne = getProduct("tg-one")!;
const mat = getProduct("felt-deskmat")!;
const NOW = new Date(2026, 11, 3, 11, 20); // 2026-12-03 local
const fixedRandom = () => 0;

function cart() {
  let { lines } = addLine([], tgOne, defaultSelection(tgOne), 2);
  ({ lines } = addLine(lines, mat, defaultSelection(mat), 1));
  return lines;
}

describe("validateOrder", () => {
  it("accepts the sample form", () => {
    expect(validateOrder(SAMPLE_FORM)).toEqual({});
  });

  it("reports every missing field of an empty form", () => {
    expect(Object.keys(validateOrder(EMPTY_FORM)).sort()).toEqual(["address1", "agree", "name", "payment", "phone"]);
  });

  it("checks phone formats", () => {
    for (const ok of ["010-1234-5678", "01012345678", "011-123-4567"]) {
      expect(validateOrder({ ...SAMPLE_FORM, phone: ok }).phone, ok).toBeUndefined();
    }
    for (const bad of ["02-123-4567", "010-12-345", "abc", "010-1234-56789"]) {
      expect(validateOrder({ ...SAMPLE_FORM, phone: bad }).phone, bad).toBeDefined();
    }
  });

  it("limits the memo and rejects unknown payment methods", () => {
    expect(validateOrder({ ...SAMPLE_FORM, memo: "가".repeat(51) }).memo).toBeDefined();
    // @ts-expect-error a tampered value
    expect(validateOrder({ ...SAMPLE_FORM, payment: "toString" }).payment).toBeDefined();
  });
});

describe("phone helpers", () => {
  it("formats as the user types", () => {
    expect(formatPhone("010")).toBe("010");
    expect(formatPhone("0101234")).toBe("010-1234");
    expect(formatPhone("01012345678")).toBe("010-1234-5678");
    expect(formatPhone("0111234567")).toBe("011-123-4567");
    expect(formatPhone("010-1234-5678-99")).toBe("010-1234-5678");
  });

  it("keeps only the last four digits", () => {
    expect(maskPhone("010-1234-5678")).toBe("010-****-5678");
  });
});

describe("orderId", () => {
  it("is TG-YYMMDD-XXXX without look-alike characters", () => {
    expect(orderId(NOW, fixedRandom)).toBe("TG-261203-2222");
    expect(orderId(NOW)).toMatch(/^TG-261203-[2-9A-HJKMNP-Z]{4}$/);
  });
});

describe("placeOrder", () => {
  it("copies prices and totals into the order", () => {
    const r = placeOrder(cart(), getProduct, SAMPLE_FORM, NOW, fixedRandom);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.order.items.map((i) => [i.slug, i.unitPrice, i.qty])).toEqual([
      ["tg-one", 189000, 2],
      ["felt-deskmat", 39000, 1],
    ]);
    expect(r.order.totals).toEqual({ count: 3, subtotal: 417000, shipping: 0, total: 417000 });
    expect(r.order.shipping).toEqual({
      name: "김타건",
      phone: "010-****-5678",
      address: "서울특별시 가상구 키보드로 87 101동 1004호",
      memo: "문 앞에 놓아 주세요",
    });
    expect(r.order.items[0].summary).toBe("65% · 크림 리니어 · 밀크 그레이 · 실버");
  });

  it("refuses an invalid form before looking at the cart", () => {
    const r = placeOrder(cart(), getProduct, EMPTY_FORM, NOW);
    expect(r).toMatchObject({ ok: false, reason: "invalid" });
  });

  it("refuses an empty cart and ignores removed products", () => {
    expect(placeOrder([], getProduct, SAMPLE_FORM, NOW)).toEqual({ ok: false, reason: "empty" });
    const ghost = [{ key: "x", slug: "gone", selection: {}, qty: 1 }];
    expect(placeOrder(ghost, getProduct, SAMPLE_FORM, NOW)).toEqual({ ok: false, reason: "empty" });
  });

  it("refuses lines that are now over stock or sold out", () => {
    const lines = [{ key: "k", slug: "tg-one", selection: { ...defaultSelection(tgOne), keycap: "cream-olive" }, qty: 7 }];
    expect(placeOrder(lines, getProduct, SAMPLE_FORM, NOW)).toEqual({ ok: false, reason: "stock", slugs: ["tg-one"] });
  });
});

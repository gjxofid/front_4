/**
 * 관리자 대시보드용 가상 주문 데이터 (지난 90일).
 *   DATABASE_URL=... npm run seed:demo
 *
 * - 가상 고객 40명(이메일 @seed.tageonso.invalid, 이름 "가상고객 01"…) — 실제 사람처럼 보이는 이름을 쓰지 않는다
 * - 주문은 실제 상품 데이터·가격 규칙(lib/pricing)으로 만들고, 결제 키는 seed_로 시작 → 토스에 없는 결제임을 표시
 * - 쇼핑몰 화면의 후기·별점에는 아무것도 넣지 않는다 (브리프 원칙: 지어낸 후기 금지)
 * - 다시 실행하면 이전 시드 데이터를 지우고 새로 만든다. 실제 방문자 데이터는 건드리지 않는다.
 */
import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { PRODUCTS } from "../src/data/products.ts";
import { applyChoice, defaultSelection, isComplete, unitPrice, variantStock, describeSelection } from "../src/lib/pricing.ts";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL이 필요합니다");
const sql = postgres(url, { max: 1, onnotice: () => {} });

// 같은 결과가 나오도록 고정 시드 난수
let s = 20261209;
const rand = () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const pick = <T,>(a: readonly T[]) => a[Math.floor(rand() * a.length)]!;
const DAY = 86_400_000;
const lineKey = (slug: string, sel: Record<string, string>) => [slug, ...Object.keys(sel).sort().map((k) => `${k}=${sel[k]}`)].join("|");

await sql.begin(async (tx) => {
  const old = await tx`select id from "user" where email like '%@seed.tageonso.invalid'`;
  if (old.length) {
    await tx`delete from orders where user_id in ${tx(old.map((r) => r.id))}`;
    await tx`delete from "user" where id in ${tx(old.map((r) => r.id))}`;
  }

  const now = Date.now();
  const customers = Array.from({ length: 40 }, (_, i) => ({
    id: `seed_user_${String(i + 1).padStart(2, "0")}`,
    name: `가상고객 ${String(i + 1).padStart(2, "0")}`,
    email: `customer${i + 1}@seed.tageonso.invalid`,
    email_verified: false,
    role: "user",
    created_at: new Date(now - (90 + Math.floor(rand() * 60)) * DAY),
    updated_at: new Date(),
  }));
  await tx`insert into "user" ${tx(customers)}`;

  let orderCount = 0;
  for (let d = 89; d >= 0; d--) {
    const date = new Date(now - d * DAY);
    const weekday = date.getUTCDay();
    // 주말·최근일수록 조금 더 많이
    const n = Math.floor(rand() * (weekday === 0 || weekday === 6 ? 7 : 5) + (90 - d) / 40);
    for (let k = 0; k < n; k++) {
      const lines: { sku: string; name: string; unitPrice: number; quantity: number }[] = [];
      for (let j = 0, m = rand() < 0.75 ? 1 : 2; j < m; j++) {
        const p = pick(PRODUCTS);
        let sel = defaultSelection(p);
        for (const g of p.optionGroups) if (rand() < 0.5) sel = applyChoice(p, sel, g.id, pick(g.choices).id).selection;
        if (!isComplete(p, sel) || variantStock(p, sel) < 1) sel = defaultSelection(p);
        const sku = lineKey(p.slug, sel);
        if (lines.some((l) => l.sku === sku)) continue;
        lines.push({ sku, name: `${p.name} (${describeSelection(p, sel)})`.slice(0, 100), unitPrice: unitPrice(p, sel), quantity: rand() < 0.85 ? 1 : 2 });
      }
      const subtotal = lines.reduce((a, l) => a + l.unitPrice * l.quantity, 0);
      const shipping = subtotal >= 50000 ? 0 : 3000;
      const r = rand();
      const status = d === 0 && r < 0.3 ? "PENDING" : r < 0.84 ? "PAID" : r < 0.91 ? "CANCELED" : r < 0.96 ? "FAILED" : "EXPIRED";
      const createdAt = new Date(date.getTime() - Math.floor(rand() * 20) * 3600_000);
      const orderNumber = `seed_${createdAt.toISOString().slice(0, 10).replace(/-/g, "")}_${randomUUID().slice(0, 8)}`;
      const first = lines[0]!.name.split(" (")[0];
      const [o] = await tx`insert into orders ${tx({
        order_number: orderNumber,
        user_id: pick(customers).id,
        status,
        amount: subtotal + shipping,
        order_name: lines.length > 1 ? `${first} 외 ${lines.length - 1}건` : first,
        payment_key: status === "PAID" || status === "CANCELED" ? `seed_${randomUUID()}` : null,
        method: status === "PAID" || status === "CANCELED" ? pick(["카드", "카드", "카드", "간편결제", "계좌이체"]) : null,
        paid_at: status === "PAID" || status === "CANCELED" ? createdAt : null,
        canceled_at: status === "CANCELED" ? new Date(createdAt.getTime() + 3600_000) : null,
        fail_reason: status === "FAILED" ? "REJECT_CARD_PAYMENT: (가상) 한도초과" : null,
        created_at: createdAt,
        updated_at: createdAt,
      })} returning id`;
      await tx`insert into order_items ${tx([...lines, ...(shipping ? [{ sku: "shipping", name: "배송비", unitPrice: shipping, quantity: 1 }] : [])].map((l) => ({ order_id: o!.id, sku: l.sku, name: l.name, unit_price: l.unitPrice, quantity: l.quantity })))}`;
      await tx`insert into order_shipping ${tx({ order_id: o!.id, name: "가상 수령인", phone: "010-****-0000", address: "서울특별시 가상구 키보드로 1", memo: "" })}`;
      orderCount++;
    }
  }
  console.log(`가상 고객 ${customers.length}명, 가상 주문 ${orderCount}건을 만들었습니다.`);
});
await sql.end();

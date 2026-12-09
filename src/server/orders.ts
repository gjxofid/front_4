import "server-only";
import { createHmac } from "node:crypto";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getProduct } from "@/data/products";
import { lineKey } from "@/lib/cart";
import { placeOrder } from "@/lib/order";
import { AppError, errors } from "@/kit/validation";
import { createOrder, type CatalogItem } from "@/kit/payments";
import { db } from "./db";
import { env } from "./env";
import { orderItems, orders, orderShipping } from "./schema";

/** 브라우저가 보내는 것은 장바구니 구성과 배송지뿐. 가격은 서버가 상품 데이터로 다시 계산한다. */
export const createOrderInput = z.object({
  lines: z
    .array(
      z.object({
        slug: z.string().regex(/^[a-z0-9-]+$/).max(60),
        selection: z.record(z.string().max(40), z.string().max(40)),
        qty: z.number().int(),
      }),
    )
    .min(1)
    .max(30),
  shipping: z.object({
    name: z.string().max(40),
    phone: z.string().max(20),
    address1: z.string().max(120),
    address2: z.string().max(120),
    memo: z.string().max(60),
    agree: z.boolean(),
  }),
});

export async function createShopOrder(userId: string, input: z.output<typeof createOrderInput>) {
  // 같은 조합이 두 줄로 오면 합친다 (줄마다 재고 한도 안이어도 합치면 넘칠 수 있음)
  const merged = new Map<string, { key: string; slug: string; selection: Record<string, string>; qty: number }>();
  for (const l of input.lines) {
    const key = lineKey(l.slug, l.selection);
    const prev = merged.get(key);
    merged.set(key, { key, slug: l.slug, selection: l.selection, qty: (prev?.qty ?? 0) + l.qty });
  }
  const lines = [...merged.values()];
  // 기존 주문 검증(입력값·재고·옵션 조합)을 서버에서 그대로 다시 실행한다
  const result = placeOrder(lines, getProduct, { ...input.shipping, payment: "card" }, new Date());
  if (!result.ok) {
    if (result.reason === "invalid") throw new AppError("VALIDATION_FAILED", "입력값을 확인해 주세요.", { fields: Object.fromEntries(Object.entries(result.errors).map(([k, v]) => [k, [v!]])) });
    if (result.reason === "stock") throw errors.conflict("재고가 바뀌어 주문할 수 없는 상품이 있어요. 장바구니에서 수량을 확인해 주세요.");
    throw errors.badRequest("주문할 상품이 없어요.");
  }
  const { order } = result;
  const catalog = new Map<string, CatalogItem>(
    order.items.map((i) => [lineKey(i.slug, i.selection), { name: `${i.name} (${i.summary})`.slice(0, 100), price: i.unitPrice }]),
  );

  const created = await createOrder(db(), {
    userId,
    items: order.items.map((i) => ({ sku: lineKey(i.slug, i.selection), quantity: i.qty })),
    catalog: async () => catalog,
    extras: [{ sku: "shipping", name: "배송비", amount: order.totals.shipping }],
  });
  // 결제창에는 상품명만 짧게
  const first = order.items[0]!;
  const [row] = await db().select({ id: orders.id }).from(orders).where(eq(orders.orderNumber, created.orderNumber));
  await db().insert(orderShipping).values({ orderId: row!.id, ...order.shipping });
  await db()
    .update(orders)
    .set({ orderName: order.items.length > 1 ? `${first.name} 외 ${order.items.length - 1}건` : first.name })
    .where(eq(orders.id, row!.id));

  if (created.amount !== order.totals.total) throw new Error("주문 금액 계산 불일치"); // 두 계산이 다르면 버그
  return { orderNumber: created.orderNumber, amount: created.amount };
}

/** 토스 결제위젯의 customerKey: 사용자마다 고정, 추측할 수 없는 값 (이메일·ID를 그대로 쓰지 않음) */
export function customerKeyOf(userId: string) {
  return `c_${createHmac("sha256", env().BETTER_AUTH_SECRET).update(`toss:${userId}`).digest("base64url").slice(0, 40)}`;
}

export async function getMyOrder(userId: string, orderNumber: string) {
  const [o] = await db().select().from(orders).where(and(eq(orders.orderNumber, orderNumber), eq(orders.userId, userId)));
  if (!o) throw errors.notFound("주문을 찾을 수 없어요.");
  const items = await db().select().from(orderItems).where(eq(orderItems.orderId, o.id));
  const [ship] = await db().select().from(orderShipping).where(eq(orderShipping.orderId, o.id));
  return toView(o, items, ship);
}

export async function listMyOrders(userId: string) {
  const rows = await db().select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt)).limit(30);
  if (rows.length === 0) return [];
  const items = await db().select().from(orderItems).where(inArray(orderItems.orderId, rows.map((r) => r.id)));
  return rows.map((o) => toView(o, items.filter((i) => i.orderId === o.id)));
}

function toView(o: typeof orders.$inferSelect, items: (typeof orderItems.$inferSelect)[], ship?: typeof orderShipping.$inferSelect) {
  return {
    orderNumber: o.orderNumber,
    status: o.status,
    amount: o.amount,
    orderName: o.orderName,
    method: o.method,
    createdAt: o.createdAt.toISOString(),
    paidAt: o.paidAt?.toISOString() ?? null,
    items: items
      .filter((i) => i.sku !== "shipping")
      .map((i) => ({ slug: i.sku.split("|")[0]!, name: i.name, unitPrice: i.unitPrice, qty: i.quantity })),
    shippingFee: items.find((i) => i.sku === "shipping")?.unitPrice ?? 0,
    shipping: ship ? { name: ship.name, phone: ship.phone, address: ship.address, memo: ship.memo } : undefined,
  };
}

export type OrderView = ReturnType<typeof toView>;

import "server-only";
import { and, count, desc, eq, gte, ilike, inArray, lt, ne, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { PRODUCTS, getProduct } from "@/data/products";
import { startingPrice, variantStock, defaultSelection } from "@/lib/pricing";
import { requireUser } from "@/kit/auth";
import { cancelOrder } from "@/kit/payments";
import { setUserRole, writeAudit } from "@/kit/rbac/server";
import { escapeLike } from "@/kit/list-query/paginate";
import { kpi, timeSeries, type Range, type Unit } from "@/kit/stats";
import { AppError, errors } from "@/kit/validation";
import { auth } from "./auth";
import { db } from "./db";
import { toss } from "./payments";
import { policy, type Permission } from "./policy";
import { assertServerMode } from "./route";
import { orderItems, orders, orderShipping, user } from "./schema";

export interface AdminActor {
  id: string;
  role: string;
  /** viewer(읽기 전용 데모)는 개인정보를 가린 값만 본다 */
  masked: boolean;
}

export async function requireAdmin(req: Request, permission: Permission = "admin:access"): Promise<AdminActor> {
  assertServerMode();
  const me = await requireUser(auth(), req);
  const role = (me as { role?: string }).role ?? "user";
  if (!policy.can(role, permission)) {
    throw policy.can(role, "admin:access")
      ? errors.forbidden("읽기 전용 데모 관리자는 바꿀 수 없어요.")
      : errors.forbidden("관리자만 볼 수 있어요.");
  }
  return { id: me.id, role, masked: role !== "admin" };
}

// ── 개인정보 가리기 (데모 관리자용) ───────────────────────────────
export const maskName = (s: string) => (s ? `${[...s.trim()][0] ?? ""}**` : "");
export function maskEmail(email: string) {
  const [local = "", domain = ""] = email.split("@");
  return `${local.slice(0, 1)}***@${domain}`;
}
/** "서울특별시 가상구 키보드로 87 101동" → "서울특별시 가상구 ***" */
export const maskAddress = (s: string) => s.split(/\s+/).slice(0, 2).join(" ") + " ***";

// ── 개요 ────────────────────────────────────────────────────────
const paid = eq(orders.status, "PAID");
const PRODUCT_SLUG = sql<string>`split_part(${orderItems.sku}, '|', 1)`;

export async function overview(range: Range, unit: Unit) {
  const base = { table: orders, dateColumn: orders.createdAt, range, where: [paid] };
  const [revenue, orderCount, customers, revenueSeries, orderSeries] = await Promise.all([
    kpi(db(), { ...base, value: sql`coalesce(sum(${orders.amount}), 0)` }),
    kpi(db(), { ...base, value: sql`count(*)` }),
    kpi(db(), { ...base, value: sql`count(distinct ${orders.userId})` }),
    timeSeries(db(), { ...base, unit, value: sql`sum(${orders.amount})` }),
    timeSeries(db(), { ...base, unit, value: sql`count(*)` }),
  ]);
  const aov = (r: number, c: number) => (c ? Math.round(r / c) : 0);
  const aovNow = aov(revenue.current, orderCount.current);
  const aovPrev = aov(revenue.previous, orderCount.previous);

  const statusRows = await db()
    .select({ status: orders.status, n: count() })
    .from(orders)
    .where(and(gte(orders.createdAt, range.from), lt(orders.createdAt, range.to)))
    .groupBy(orders.status);

  return {
    kpis: {
      revenue,
      orders: orderCount,
      averageOrder: { current: aovNow, previous: aovPrev, change: aovNow - aovPrev, changeRate: aovPrev ? (aovNow - aovPrev) / aovPrev : null },
      customers,
    },
    series: revenueSeries.map((p, i) => ({ bucket: p.bucket, revenue: p.value, orders: orderSeries[i]?.value ?? 0 })),
    topProducts: await productSales(range, 5),
    statuses: Object.fromEntries(statusRows.map((r) => [r.status, Number(r.n)])),
  };
}

/** 상품별 판매 수량·매출 (결제 완료 주문 기준, 배송비 제외) */
async function productSales(range: Range, limit?: number) {
  const q = db()
    .select({ slug: PRODUCT_SLUG, units: sql<number>`sum(${orderItems.quantity})`, revenue: sql<number>`sum(${orderItems.quantity} * ${orderItems.unitPrice})` })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(and(paid, ne(orderItems.sku, "shipping"), gte(orders.createdAt, range.from), lt(orders.createdAt, range.to)))
    .groupBy(sql`1`)
    .orderBy(sql`3 desc`, sql`1`);
  const rows = limit ? await q.limit(limit) : await q;
  return rows.map((r) => ({ slug: r.slug, name: getProduct(r.slug)?.name ?? r.slug, units: Number(r.units), revenue: Number(r.revenue) }));
}

// ── 주문 ────────────────────────────────────────────────────────
export const ORDER_STATUSES = ["PENDING", "PAID", "FAILED", "CANCELED", "EXPIRED"] as const;
export const adminOrdersQuery = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  q: z.string().trim().max(60).optional().transform((v) => v || undefined),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  sort: z.enum(["-createdAt", "createdAt", "-amount", "amount"]).default("-createdAt"),
});
const PAGE_SIZE = 20;

export async function listOrders(query: z.output<typeof adminOrdersQuery>, actor: AdminActor) {
  const where: SQL[] = [];
  if (query.status) where.push(eq(orders.status, query.status));
  if (query.q) {
    const like = `%${escapeLike(query.q)}%`;
    where.push(or(ilike(orders.orderNumber, like), ilike(orders.orderName, like))!);
  }
  const cond = where.length ? and(...where) : undefined;
  const col = query.sort.endsWith("amount") ? orders.amount : orders.createdAt;
  const dir = query.sort.startsWith("-") ? desc(col) : col;
  const [rows, [{ n } = { n: 0 }]] = await Promise.all([
    db().select().from(orders).where(cond).orderBy(dir, desc(orders.id)).limit(PAGE_SIZE).offset((query.page - 1) * PAGE_SIZE),
    db().select({ n: count() }).from(orders).where(cond),
  ]);
  const names = await customerNames(rows.map((r) => r.userId));
  const total = Number(n);
  return {
    total,
    page: query.page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    items: rows.map((o) => {
      const c = names.get(o.userId);
      return {
        orderNumber: o.orderNumber,
        orderName: o.orderName,
        status: o.status,
        amount: o.amount,
        method: o.method,
        createdAt: o.createdAt.toISOString(),
        customer: c ? (actor.masked ? maskName(c.name) : c.name) : "-",
      };
    }),
  };
}

async function customerNames(ids: string[]) {
  const unique = [...new Set(ids)];
  if (!unique.length) return new Map<string, { name: string; email: string }>();
  const rows = await db().select({ id: user.id, name: user.name, email: user.email }).from(user).where(inArray(user.id, unique));
  return new Map(rows.map((r) => [r.id, r]));
}

export async function orderDetail(orderNumber: string, actor: AdminActor) {
  const [o] = await db().select().from(orders).where(eq(orders.orderNumber, orderNumber));
  if (!o) throw errors.notFound("주문을 찾을 수 없어요.");
  const [items, [ship], names] = await Promise.all([
    db().select().from(orderItems).where(eq(orderItems.orderId, o.id)),
    db().select().from(orderShipping).where(eq(orderShipping.orderId, o.id)),
    customerNames([o.userId]),
  ]);
  const c = names.get(o.userId);
  return {
    orderNumber: o.orderNumber,
    status: o.status,
    amount: o.amount,
    method: o.method,
    failReason: o.failReason,
    createdAt: o.createdAt.toISOString(),
    paidAt: o.paidAt?.toISOString() ?? null,
    canceledAt: o.canceledAt?.toISOString() ?? null,
    customer: c ? { name: actor.masked ? maskName(c.name) : c.name, email: actor.masked ? maskEmail(c.email) : c.email } : null,
    items: items.map((i) => ({ sku: i.sku, name: i.name, unitPrice: i.unitPrice, qty: i.quantity })),
    shipping: ship
      ? {
          name: actor.masked ? maskName(ship.name) : ship.name,
          phone: ship.phone, // 저장할 때부터 가운데를 가린 값
          address: actor.masked ? maskAddress(ship.address) : ship.address,
          memo: actor.masked ? "" : ship.memo,
        }
      : null,
  };
}

/**
 * 주문 취소 (관리자만). 실제 토스 결제는 토스에 취소를 요청하고,
 * 시드 스크립트로 만든 가상 주문(paymentKey가 seed_로 시작)은 토스에 없는 결제라 DB에서만 취소한다.
 */
export async function cancelAdminOrder(orderNumber: string, reason: string, actor: AdminActor) {
  const [o] = await db().select().from(orders).where(eq(orders.orderNumber, orderNumber));
  if (!o) throw errors.notFound("주문을 찾을 수 없어요.");
  let status: string;
  if (o.paymentKey?.startsWith("seed_")) {
    if (o.status !== "PAID") throw errors.conflict("결제 완료된 주문만 취소할 수 있어요.");
    await db().update(orders).set({ status: "CANCELED", canceledAt: new Date() }).where(and(eq(orders.id, o.id), eq(orders.status, "PAID")));
    status = "CANCELED";
  } else {
    const client = toss();
    if (!client) throw errors.upstream("결제 설정이 없어요.");
    status = (await cancelOrder(db(), client, { orderNumber, reason })).status;
  }
  await writeAudit(db(), { actorId: actor.id, action: "order.cancel", targetType: "order", targetId: orderNumber, meta: { reason } });
  return { orderNumber, status };
}

// ── 상품 ────────────────────────────────────────────────────────
const LOW_STOCK = 5;

export async function productReport(range: Range) {
  const sales = new Map((await productSales(range)).map((s) => [s.slug, s]));
  return PRODUCTS.map((p) => {
    const lowStock = p.optionGroups.flatMap((g) =>
      g.choices.filter((c) => c.stock !== undefined && c.stock <= LOW_STOCK).map((c) => ({ group: g.label, choice: c.label, stock: c.stock! })),
    );
    const s = sales.get(p.slug);
    return {
      slug: p.slug,
      name: p.name,
      category: p.category,
      startingPrice: startingPrice(p),
      defaultStock: variantStock(p, defaultSelection(p)),
      lowStock,
      units: s?.units ?? 0,
      revenue: s?.revenue ?? 0,
    };
  }).sort((a, b) => b.revenue - a.revenue || a.name.localeCompare(b.name));
}

// ── 고객 ────────────────────────────────────────────────────────
export const adminCustomersQuery = z.object({
  q: z.string().trim().max(60).optional().transform((v) => v || undefined),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

export async function listCustomers(query: z.output<typeof adminCustomersQuery>, actor: AdminActor) {
  const cond = query.q ? or(ilike(user.name, `%${escapeLike(query.q)}%`), ilike(user.email, `%${escapeLike(query.q)}%`)) : undefined;
  const stats = db()
    .select({
      userId: orders.userId,
      orderCount: sql<number>`count(*) filter (where ${orders.status} = 'PAID')`.as("order_count"),
      spent: sql<number>`coalesce(sum(${orders.amount}) filter (where ${orders.status} = 'PAID'), 0)`.as("spent"),
      lastOrderAt: sql<Date | null>`max(${orders.createdAt})`.as("last_order_at"),
    })
    .from(orders)
    .groupBy(orders.userId)
    .as("s");
  const [rows, [{ n } = { n: 0 }]] = await Promise.all([
    db()
      .select({ id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt, orderCount: stats.orderCount, spent: stats.spent, lastOrderAt: stats.lastOrderAt })
      .from(user)
      .leftJoin(stats, eq(stats.userId, user.id))
      .where(cond)
      .orderBy(sql`coalesce(${stats.spent}, 0) desc`, desc(user.createdAt))
      .limit(PAGE_SIZE)
      .offset((query.page - 1) * PAGE_SIZE),
    db().select({ n: count() }).from(user).where(cond),
  ]);
  const total = Number(n);
  return {
    total,
    page: query.page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    items: rows.map((r) => ({
      id: r.id,
      name: actor.masked ? maskName(r.name) : r.name,
      email: actor.masked ? maskEmail(r.email) : r.email,
      role: r.role,
      joinedAt: r.createdAt.toISOString(),
      orderCount: Number(r.orderCount ?? 0),
      spent: Number(r.spent ?? 0),
      lastOrderAt: r.lastOrderAt ? new Date(r.lastOrderAt).toISOString() : null,
    })),
  };
}

export async function changeRole(targetUserId: string, role: string, actor: AdminActor) {
  if (targetUserId === actor.id) throw new AppError("BAD_REQUEST", "내 역할은 여기서 바꿀 수 없어요.");
  // viewer는 방문자용 데모 역할이라 사람에게 직접 주지 않는다
  if (role === "viewer") throw new AppError("BAD_REQUEST", "읽기 전용 데모 역할은 직접 줄 수 없어요.");
  return setUserRole(db(), { policy, targetUserId, role, actorId: actor.id });
}

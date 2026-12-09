import "server-only";
import { and, eq, inArray, like, or } from "drizzle-orm";
import { z } from "zod";
import { getProduct } from "@/data/products";
import { errors } from "@/kit/validation";
import { paginate } from "@/kit/list-query";
import { db } from "./db";
import { orderItems, orders, reviews, user } from "./schema";
import { uploads } from "./uploads";

export const REVIEW_MIN = 10;
export const REVIEW_MAX = 1000;
export const REVIEW_PHOTOS_MAX = 3;

export const reviewInput = z.object({
  body: z.string().trim().min(REVIEW_MIN, `${REVIEW_MIN}자 이상 적어 주세요`).max(REVIEW_MAX, `${REVIEW_MAX}자까지 적을 수 있어요`),
  images: z.array(z.string().max(300)).max(REVIEW_PHOTOS_MAX, `사진은 ${REVIEW_PHOTOS_MAX}장까지예요`).default([]),
});

export const reviewListQuery = z.object({
  cursor: z.string().max(500).optional(),
  limit: z.coerce.number().int().min(1).max(20).default(5),
});

function assertProduct(slug: string) {
  if (!getProduct(slug)) throw errors.notFound("상품을 찾을 수 없어요.");
}

/** 이름 일부만 공개: "허태량" → "허**", "체험 손님 AB12" → "체**" */
export function maskName(name: string) {
  const first = [...name.trim()][0] ?? "익";
  return `${first}**`;
}

/** 이 사용자가 이 상품을 결제 완료했는지: 결제 완료 주문 중 sku가 "slug" 또는 "slug|..."인 항목 */
async function paidOrderFor(userId: string, slug: string) {
  const [row] = await db()
    .select({ orderId: orders.id })
    .from(orders)
    .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
    .where(and(eq(orders.userId, userId), eq(orders.status, "PAID"), or(eq(orderItems.sku, slug), like(orderItems.sku, `${slug}|%`))))
    .limit(1);
  return row?.orderId;
}

export async function eligibility(userId: string, slug: string) {
  assertProduct(slug);
  const [existing] = await db().select({ id: reviews.id }).from(reviews).where(and(eq(reviews.userId, userId), eq(reviews.productSlug, slug)));
  if (existing) return { canWrite: false as const, reason: "already" as const, reviewId: existing.id };
  const orderId = await paidOrderFor(userId, slug);
  if (!orderId) return { canWrite: false as const, reason: "not-purchased" as const };
  return { canWrite: true as const, photos: uploads().uploader !== null };
}

export async function createReview(userId: string, slug: string, input: z.output<typeof reviewInput>) {
  assertProduct(slug);
  const orderId = await paidOrderFor(userId, slug);
  if (!orderId) throw errors.forbidden("결제를 마친 상품에만 후기를 쓸 수 있어요.");
  const images: string[] = [];
  if (input.images.length) {
    const up = uploads().uploader;
    if (!up) throw errors.badRequest("사진 업로드를 지금은 쓸 수 없어요.");
    // 키마다 다시 확인: 내 파일인지, 실제 이미지인지
    for (const key of new Set(input.images)) images.push((await up.confirm(key, userId)).key);
  }
  try {
    const [row] = await db().insert(reviews).values({ userId, productSlug: slug, orderId, body: input.body, images }).returning();
    return row!;
  } catch (err) {
    if ((err as { cause?: { code?: string } }).cause?.code === "23505" || (err as { code?: string }).code === "23505") {
      throw errors.conflict("이 상품에는 이미 후기를 썼어요.");
    }
    throw err;
  }
}

export async function listReviews(slug: string, query: z.output<typeof reviewListQuery>, viewerId?: string) {
  assertProduct(slug);
  const page = await paginate(db(), reviews, {
    sortColumns: { createdAt: reviews.createdAt },
    idColumn: reviews.id,
    sort: { field: "createdAt", direction: "desc" },
    limit: query.limit,
    cursor: query.cursor,
    where: [eq(reviews.productSlug, slug)],
    withTotal: !query.cursor,
  });
  const ids = [...new Set(page.items.map((r) => r.userId))];
  const names = ids.length ? await db().select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, ids)) : [];
  const nameOf = new Map(names.map((n) => [n.id, n.name]));
  const up = uploads().uploader;
  return {
    total: page.total,
    nextCursor: page.nextCursor,
    items: page.items.map((r) => ({
      id: r.id,
      author: maskName(nameOf.get(r.userId) ?? ""),
      mine: r.userId === viewerId,
      body: r.body,
      images: up ? r.images.map((k) => up.publicUrl(k)) : [],
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export async function deleteReview(userId: string, id: string) {
  const [row] = await db().select().from(reviews).where(eq(reviews.id, id));
  if (!row || row.userId !== userId) throw errors.notFound("후기를 찾을 수 없어요.");
  await db().delete(reviews).where(eq(reviews.id, id));
  const up = uploads().uploader;
  if (up) for (const key of row.images) await up.remove(key, userId).catch(() => {});
}

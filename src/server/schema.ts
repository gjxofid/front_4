import { index, pgTable, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { authSchema, user } from "../kit/auth/schema";
import { idColumn, timestamps } from "../kit/db/columns";
import { orders, paymentsSchema } from "../kit/payments/schema";
import { rbacSchema } from "../kit/rbac/schema";

export * from "../kit/auth/schema";
export * from "../kit/payments/schema";
export * from "../kit/rbac/schema";

/** 배송 정보. 휴대폰 번호는 기존 데모와 같이 가운데를 가려서 저장한다. */
export const orderShipping = pgTable("order_shipping", {
  orderId: uuid("order_id").primaryKey().references(() => orders.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  memo: text("memo").notNull().default(""),
});

/**
 * 구매 후기. 결제 완료한 상품에만, 상품당 한 사람 하나. 별점은 받지 않는다(지어낸 별점과 혼동 방지·브리프 원칙).
 * images: 업로드 모듈이 확인한 저장소 key 목록(최대 3장)
 */
export const reviews = pgTable(
  "reviews",
  {
    id: idColumn(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    productSlug: text("product_slug").notNull(),
    orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    images: text("images").array().notNull().default([]),
    ...timestamps(),
  },
  (t) => [uniqueIndex("reviews_user_product_uq").on(t.userId, t.productSlug), index("reviews_product_created_idx").on(t.productSlug, t.createdAt)],
);

export const schema = { ...authSchema, ...paymentsSchema, ...rbacSchema, orderShipping, reviews };

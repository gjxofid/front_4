import { z } from "zod";
import { defineRoute } from "@/kit/validation";
import { cancelAdminOrder, requireAdmin } from "@/server/admin";

export const POST = defineRoute(
  {
    params: z.object({ orderNumber: z.string().regex(/^[A-Za-z0-9_-]{6,64}$/) }),
    body: z.object({ reason: z.string().trim().min(2, "취소 사유를 적어 주세요").max(200) }),
  },
  async ({ req, params, body }) => {
    const me = await requireAdmin(req, "orders:cancel");
    return cancelAdminOrder(params.orderNumber, body.reason, me);
  },
);

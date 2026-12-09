import { z } from "zod";
import { defineRoute } from "@/kit/validation";
import { changeRole, requireAdmin } from "@/server/admin";
import { policy } from "@/server/policy";

export const PATCH = defineRoute(
  { params: z.object({ id: z.string().min(1).max(100) }), body: z.object({ role: z.enum(policy.roles) }) },
  async ({ req, params, body }) => {
    const me = await requireAdmin(req, "users:role");
    return changeRole(params.id, body.role, me);
  },
);

import { defineRoute } from "@/kit/validation";
import { requireAdmin } from "@/server/admin";
import { policy } from "@/server/policy";

/** 관리자 화면이 메뉴·버튼을 그릴 때 쓰는 내 권한 (실제 차단은 각 API가 따로 한다) */
export const GET = defineRoute({}, async ({ req }) => {
  const me = await requireAdmin(req);
  return { role: me.role, permissions: policy.permissionsOf(me.role), masked: me.masked };
});

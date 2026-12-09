import { definePolicy } from "@/kit/rbac/policy";

/**
 * 관리자 권한표. 화면(메뉴·버튼 표시)과 API(실제 차단)가 같은 표를 쓴다.
 *
 * - admin: 모든 권한 (첫 관리자는 `npm run admin:promote -- <이메일>`로 지정)
 * - viewer: 읽기 전용 데모 관리자. 포트폴리오 방문자가 "관리자 화면 둘러보기"로 받는 역할.
 *   방문자에게 진짜 관리자 권한을 주면 다른 사람의 주문을 취소할 수 있으므로 변경 권한은 없다.
 */
export const policy = definePolicy({
  roles: ["user", "viewer", "admin"],
  permissions: {
    "admin:access": ["viewer", "admin"],
    "orders:read": ["viewer", "admin"],
    "orders:cancel": ["admin"],
    "products:read": ["viewer", "admin"],
    "customers:read": ["viewer", "admin"],
    "users:role": ["admin"],
  },
});

export type Permission = Parameters<typeof policy.can>[1];

"use client";

import { authClient } from "@/kit/auth/client";
import { SERVER_MODE } from "@/lib/mode";
import { useAccount } from "@/store/account";

export interface SessionUser {
  name: string;
  /** "데모 계정으로 체험"으로 만든 일회용 계정 (서버 모드) 또는 닉네임 데모 로그인 */
  demo: boolean;
}

export interface SessionState {
  ready: boolean;
  user: SessionUser | null;
  logout: () => Promise<void>;
}

function useDemoSession(): SessionState {
  const user = useAccount((s) => s.user);
  const hydrated = useAccount((s) => s.hydrated);
  const logout = useAccount((s) => s.logout);
  return { ready: hydrated, user: user ? { name: user.nickname, demo: true } : null, logout: async () => logout() };
}

function useServerSession(): SessionState {
  const { data, isPending } = authClient.useSession();
  return {
    ready: !isPending,
    user: data ? { name: data.user.name, demo: data.user.email.endsWith("@demo.tageonso.invalid") } : null,
    logout: async () => {
      await authClient.signOut();
    },
  };
}

/** 데모 모드든 서버 모드든 같은 모양으로 로그인 상태를 준다. 모드는 빌드할 때 고정되므로 훅 순서가 바뀌지 않는다. */
export const useSessionUser: () => SessionState = SERVER_MODE ? useServerSession : useDemoSession;

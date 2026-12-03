"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { type DemoUser, makeDemoUser, toggleWish } from "@/lib/account";

interface AccountState {
  user: DemoUser | null;
  wishlist: string[];
  hydrated: boolean;
  login: (nickname: string) => void;
  logout: () => void;
  toggleWish: (slug: string) => boolean;
}

/** Demo login and wishlist, kept in this browser only. */
export const useAccount = create<AccountState>()(
  persist(
    (set, get) => ({
      user: null,
      wishlist: [],
      hydrated: false,
      login: (nickname) => set({ user: makeDemoUser(nickname, new Date()) }),
      logout: () => set({ user: null }),
      toggleWish: (slug) => {
        const next = toggleWish(get().wishlist, slug);
        set({ wishlist: next });
        return next.includes(slug);
      },
    }),
    {
      name: "tageonso-account",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ user: s.user, wishlist: s.wishlist }),
      skipHydration: true,
      onRehydrateStorage: () => () => useAccount.setState({ hydrated: true }),
    },
  ),
);

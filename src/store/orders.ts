"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Order } from "@/lib/order";

const MAX_ORDERS = 20;

interface OrdersState {
  orders: Order[];
  hydrated: boolean;
  add: (order: Order) => void;
}

/** Placed (fictional) orders, newest first, kept in this browser only. */
export const useOrders = create<OrdersState>()(
  persist(
    (set, get) => ({
      orders: [],
      hydrated: false,
      add: (order) => set({ orders: [order, ...get().orders].slice(0, MAX_ORDERS) }),
    }),
    {
      name: "tageonso-orders",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ orders: s.orders }),
      skipHydration: true,
      onRehydrateStorage: () => () => useOrders.setState({ hydrated: true }),
    },
  ),
);

"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { getProduct } from "@/data/products";
import { type CartLine, addLine, setLineQty } from "@/lib/cart";
import type { Product, Selection } from "@/lib/types";

interface CartState {
  lines: CartLine[];
  /** true once the saved cart has been read from localStorage */
  hydrated: boolean;
  /** returns how many units were actually added */
  add: (product: Product, selection: Selection, qty: number) => number;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      hydrated: false,
      add: (product, selection, qty) => {
        const { lines, added } = addLine(get().lines, product, selection, qty);
        if (added > 0) set({ lines });
        return added;
      },
      setQty: (key, qty) => set({ lines: setLineQty(get().lines, key, qty, getProduct) }),
      remove: (key) => set({ lines: get().lines.filter((l) => l.key !== key) }),
      clear: () => set({ lines: [] }),
    }),
    {
      name: "tageonso-cart",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ lines: s.lines }),
      // read after mount (see StoreHydrator) so server and first client render match
      skipHydration: true,
      onRehydrateStorage: () => () => useCart.setState({ hydrated: true }),
    },
  ),
);

/** Cart drawer open/close, shared by the header button and "담기" toasts. */
interface CartUiState {
  open: boolean;
  setOpen: (open: boolean) => void;
}

export const useCartUi = create<CartUiState>()((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));

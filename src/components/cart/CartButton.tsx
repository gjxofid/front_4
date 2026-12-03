"use client";

import { ShoppingBag } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { getProduct } from "@/data/products";
import { cartTotals } from "@/lib/cart";
import { useCart, useCartUi } from "@/store/cart";

export function CartButton() {
  const lines = useCart((s) => s.lines);
  const hydrated = useCart((s) => s.hydrated);
  const setOpen = useCartUi((s) => s.setOpen);
  const reduce = useReducedMotion();
  const count = hydrated ? cartTotals(lines, getProduct).count : 0;

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="relative flex h-10 items-center gap-2 rounded-full px-3 text-[15px] transition-colors hover:bg-surface-2"
      aria-label={`장바구니, ${count}개 담김`}
      aria-haspopup="dialog"
    >
      <ShoppingBag size={20} aria-hidden="true" />
      <span className="hidden sm:inline">장바구니</span>
      <AnimatePresence initial={false}>
        {count > 0 && (
          <motion.span
            key={count}
            initial={reduce ? false : { scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 520, damping: 22 }}
            className="tabular grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[12px] font-semibold text-white"
            aria-hidden="true"
          >
            {count}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

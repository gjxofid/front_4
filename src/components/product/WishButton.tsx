"use client";

import { Heart } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useAccount } from "@/store/account";
import { useToast } from "@/store/toast";

export function WishButton({ slug, name }: { slug: string; name: string }) {
  const wished = useAccount((s) => s.hydrated && s.wishlist.includes(slug));
  const toggle = useAccount((s) => s.toggleWish);
  const toast = useToast((s) => s.show);
  const reduce = useReducedMotion();

  return (
    <motion.button
      type="button"
      aria-pressed={wished}
      aria-label={`${name} 찜하기`}
      whileTap={reduce ? undefined : { scale: 0.85 }}
      onClick={() => {
        const now = toggle(slug);
        toast({ message: now ? "찜 목록에 담았어요" : "찜 목록에서 뺐어요", detail: now ? "마이페이지에서 볼 수 있어요." : undefined });
      }}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line-strong bg-surface transition-colors hover:border-fg"
    >
      <Heart
        size={20}
        aria-hidden="true"
        className={wished ? "fill-accent text-accent" : "text-fg"}
      />
    </motion.button>
  );
}

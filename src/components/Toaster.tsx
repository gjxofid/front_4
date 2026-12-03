"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { useToast } from "@/store/toast";

export function Toaster() {
  const { toasts, dismiss } = useToast();
  const reduce = useReducedMotion();
  return (
    // the live region always exists so screen readers announce new toasts;
    // on phones it sits above the sticky buy bar
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col items-center gap-2 px-4 pb-[calc(84px+env(safe-area-inset-bottom))] lg:pb-6"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout={!reduce}
            initial={reduce ? false : { y: 24, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { y: 12, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-fg px-4 py-3 text-white shadow-card"
            role="status"
          >
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-medium">{t.message}</p>
              {t.detail && <p className={`mt-0.5 text-[13px] ${t.tone === "warn" ? "text-[#ffb38a]" : "text-white/75"}`}>{t.detail}</p>}
            </div>
            {t.action && (
              <button
                type="button"
                onClick={() => {
                  t.action!.run();
                  dismiss(t.id);
                }}
                className="shrink-0 rounded-full bg-white/15 px-3 py-1.5 text-[14px] font-medium hover:bg-white/25"
              >
                {t.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full hover:bg-white/15"
              aria-label="알림 닫기"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

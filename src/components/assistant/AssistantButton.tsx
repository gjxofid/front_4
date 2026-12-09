"use client";

import { Sparkles } from "lucide-react";
import { useAssistant } from "@/store/assistant";

/** Header button that opens the shopping assistant. Rendered only when the assistant is enabled. */
export function AssistantButton() {
  const setOpen = useAssistant((s) => s.setOpen);
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="flex h-10 items-center gap-2 rounded-full px-3 text-[15px] transition-colors hover:bg-surface-2"
      aria-haspopup="dialog"
      aria-label="쇼핑 도우미 열기"
    >
      <Sparkles size={19} aria-hidden="true" />
      <span className="hidden sm:inline">도우미</span>
    </button>
  );
}

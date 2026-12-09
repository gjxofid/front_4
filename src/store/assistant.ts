"use client";

import { create } from "zustand";
import { type Exchange, applyEvent, createLineDecoder, historyFor } from "@/lib/agent/client";

interface AssistantState {
  open: boolean;
  exchanges: Exchange[];
  busy: boolean;
  setOpen: (open: boolean) => void;
  ask: (question: string) => Promise<void>;
  stop: () => void;
  retry: () => void;
  reset: () => void;
}

let controller: AbortController | null = null;
let nextId = 1;

async function errorMessage(res: Response): Promise<string> {
  if (res.status === 429) return "질문이 너무 많아요. 잠시 후 다시 시도해 주세요.";
  if (res.status === 404) return "지금은 도우미를 쓸 수 없어요.";
  try {
    const body = (await res.json()) as { error?: { message?: string } };
    if (body.error?.message) return body.error.message;
  } catch {
    // not JSON
  }
  return "답변을 받지 못했어요. 다시 시도해 주세요.";
}

/** Conversation lives in memory only: it survives page changes but not a reload. */
export const useAssistant = create<AssistantState>()((set, get) => {
  const update = (id: number, fn: (ex: Exchange) => Exchange) =>
    set({ exchanges: get().exchanges.map((ex) => (ex.id === id ? fn(ex) : ex)) });

  return {
    open: false,
    exchanges: [],
    busy: false,
    setOpen: (open) => set({ open }),

    ask: async (raw) => {
      const question = raw.trim();
      if (!question || get().busy) return;
      const history = historyFor(get().exchanges, question);
      const id = nextId++;
      set({
        busy: true,
        exchanges: [...get().exchanges, { id, question, answer: "", steps: [], cards: [], status: "streaming" }],
      });

      controller = new AbortController();
      try {
        const res = await fetch("/api/assistant", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ messages: history }),
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          const notice = await errorMessage(res);
          update(id, (ex) => ({ ...ex, status: "error", notice }));
          return;
        }
        const reader = res.body.getReader();
        const lines = createLineDecoder((event) => update(id, (ex) => applyEvent(ex, event)));
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          lines.push(value);
        }
        lines.end();
        // the stream ended without a done/error event (server cut off)
        update(id, (ex) => (ex.status === "streaming" ? { ...ex, status: "error", notice: "연결이 끊겼어요. 다시 시도해 주세요." } : ex));
      } catch {
        update(id, (ex) =>
          controller?.signal.aborted
            ? { ...ex, status: "stopped", notice: "중지했어요." }
            : { ...ex, status: "error", notice: "네트워크 문제로 답변을 받지 못했어요." },
        );
      } finally {
        controller = null;
        set({ busy: false });
      }
    },

    stop: () => controller?.abort(),

    retry: () => {
      const last = get().exchanges.at(-1);
      if (!last || get().busy) return;
      set({ exchanges: get().exchanges.slice(0, -1) });
      void get().ask(last.question);
    },

    reset: () => {
      controller?.abort();
      set({ exchanges: [] });
    },
  };
});

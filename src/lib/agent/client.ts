import type { AgentEvent, ChatTurn, DoneReason } from "./loop";
import type { RecommendationCard } from "./tools";

/*
 * Browser side of the assistant, kept free of React so it can be unit tested:
 * reading the NDJSON stream and folding events into one question/answer exchange.
 */

export interface Step {
  id: string;
  label: string;
  status: "running" | "ok" | "error";
  summary?: string;
}

export interface Exchange {
  id: number;
  question: string;
  answer: string;
  steps: Step[];
  cards: RecommendationCard[];
  status: "streaming" | "done" | "error" | "stopped";
  /** shown under the answer when the run ended early or failed */
  notice?: string;
  test?: boolean;
}

const DONE_NOTICES: Partial<Record<DoneReason, string>> = {
  max_turns: "확인할 단계가 많아 여기서 멈췄어요. 조건을 조금 더 구체적으로 알려 주세요.",
  budget: "답변이 길어져 여기서 멈췄어요. 질문을 나눠서 해 주세요.",
  max_tokens: "답변이 길어 일부가 잘렸어요.",
  refusal: "이 요청에는 답할 수 없어요. 상품 추천이나 옵션 질문을 해 주세요.",
  aborted: "중지했어요.",
};

export function applyEvent(ex: Exchange, event: AgentEvent): Exchange {
  switch (event.type) {
    case "start":
      return { ...ex, test: event.test };
    case "tool_start":
      return { ...ex, steps: [...ex.steps, { id: event.id, label: event.label, status: "running" }] };
    case "tool_end":
      return {
        ...ex,
        steps: ex.steps.map((s) => (s.id === event.id ? { ...s, status: event.ok ? "ok" : "error", summary: event.summary } : s)),
      };
    case "text":
      return { ...ex, answer: ex.answer + event.delta };
    case "cards":
      return { ...ex, cards: event.cards };
    case "done":
      return {
        ...ex,
        status: event.reason === "aborted" ? "stopped" : "done",
        notice: DONE_NOTICES[event.reason],
        // a step can't still be running once the run is over
        steps: ex.steps.map((s) => (s.status === "running" ? { ...s, status: "error" } : s)),
      };
    case "error":
      return { ...ex, status: "error", notice: event.message, steps: ex.steps.map((s) => (s.status === "running" ? { ...s, status: "error" } : s)) };
  }
}

/** Splits a byte stream into JSON lines; a line may arrive in several chunks. */
export function createLineDecoder(onEvent: (e: AgentEvent) => void) {
  const decoder = new TextDecoder();
  let buffer = "";
  const flushLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      onEvent(JSON.parse(trimmed) as AgentEvent);
    } catch {
      // ignore a malformed line rather than dropping the whole answer
    }
  };
  return {
    push(chunk: Uint8Array) {
      buffer += decoder.decode(chunk, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      lines.forEach(flushLine);
    },
    end() {
      buffer += decoder.decode();
      flushLine(buffer);
      buffer = "";
    },
  };
}

/** Earlier exchanges as plain text for the next request (most recent first to be kept). */
export function historyFor(exchanges: Exchange[], question: string, maxMessages = 10): ChatTurn[] {
  const turns: ChatTurn[] = [];
  for (const ex of exchanges) {
    if (ex.status === "error" || !ex.answer.trim()) continue;
    turns.push({ role: "user", text: ex.question }, { role: "assistant", text: ex.answer.slice(0, 2000) });
  }
  turns.push({ role: "user", text: question });
  // keep whole pairs: drop from the front, and never start with an answer
  let kept = turns.slice(-maxMessages);
  if (kept[0]?.role === "assistant") kept = kept.slice(1);
  return kept;
}

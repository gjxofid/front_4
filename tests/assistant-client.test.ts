import { describe, expect, it } from "vitest";
import { type Exchange, applyEvent, createLineDecoder, historyFor } from "@/lib/agent/client";
import type { AgentEvent } from "@/lib/agent/loop";

const empty = (): Exchange => ({ id: 1, question: "q", answer: "", steps: [], cards: [], status: "streaming" });
const fold = (events: AgentEvent[]) => events.reduce(applyEvent, empty());

describe("applyEvent", () => {
  it("tracks steps, text and cards", () => {
    const ex = fold([
      { type: "start", model: "m", test: true },
      { type: "tool_start", id: "a", name: "search_products", label: "상품 검색" },
      { type: "tool_end", id: "a", name: "search_products", ok: true, summary: "3개 찾음" },
      { type: "text", delta: "추천" },
      { type: "text", delta: "해요" },
      { type: "cards", cards: [{ slug: "tg-lite", name: "n", selection: {}, description: "d", unitPrice: 1, stock: 1, reason: "r" }] },
      { type: "done", reason: "end", turns: 2, usage: { input: 1, output: 1 } },
    ]);
    expect(ex).toMatchObject({ test: true, answer: "추천해요", status: "done", notice: undefined });
    expect(ex.steps).toEqual([{ id: "a", label: "상품 검색", status: "ok", summary: "3개 찾음" }]);
    expect(ex.cards).toHaveLength(1);
  });

  it("explains early stops and never leaves a step spinning", () => {
    const ex = fold([
      { type: "tool_start", id: "a", name: "search_products", label: "상품 검색" },
      { type: "done", reason: "max_turns", turns: 6, usage: { input: 1, output: 1 } },
    ]);
    expect(ex.steps[0].status).toBe("error");
    expect(ex.notice).toContain("멈췄어요");
    expect(fold([{ type: "done", reason: "aborted", turns: 1, usage: { input: 0, output: 0 } }]).status).toBe("stopped");
    expect(fold([{ type: "error", message: "문제" }])).toMatchObject({ status: "error", notice: "문제" });
  });
});

describe("createLineDecoder", () => {
  it("joins lines split across chunks, including split multi-byte characters", () => {
    const got: AgentEvent[] = [];
    const d = createLineDecoder((e) => got.push(e));
    const bytes = new TextEncoder().encode(`${JSON.stringify({ type: "text", delta: "한글" })}\n{"type":"text","delta":"둘"}`);
    // cut in the middle of "한" (3 bytes in UTF-8)
    d.push(bytes.slice(0, 26));
    d.push(bytes.slice(26));
    d.end();
    expect(got).toEqual([
      { type: "text", delta: "한글" },
      { type: "text", delta: "둘" },
    ]);
  });

  it("skips a malformed line instead of failing", () => {
    const got: AgentEvent[] = [];
    const d = createLineDecoder((e) => got.push(e));
    d.push(new TextEncoder().encode('oops\n{"type":"text","delta":"ok"}\n'));
    d.end();
    expect(got).toEqual([{ type: "text", delta: "ok" }]);
  });
});

describe("historyFor", () => {
  const done = (id: number, q: string, a: string): Exchange => ({ ...empty(), id, question: q, answer: a, status: "done" });

  it("sends earlier answered exchanges plus the new question, skipping failed ones", () => {
    const h = historyFor([done(1, "q1", "a1"), { ...done(2, "q2", ""), status: "error" }], "q3");
    expect(h).toEqual([
      { role: "user", text: "q1" },
      { role: "assistant", text: "a1" },
      { role: "user", text: "q3" },
    ]);
  });

  it("keeps at most the last messages and never starts with an answer", () => {
    const many = Array.from({ length: 8 }, (_, i) => done(i, `q${i}`, `a${i}`));
    const h = historyFor(many, "new", 10);
    expect(h.length).toBeLessThanOrEqual(10);
    expect(h[0].role).toBe("user");
    expect(h.at(-1)).toEqual({ role: "user", text: "new" });
  });
});

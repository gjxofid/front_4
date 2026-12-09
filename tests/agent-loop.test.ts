import { describe, expect, it } from "vitest";
import { PRODUCTS } from "@/data/products";
import {
  type AgentEvent,
  type ContentBlock,
  type ModelClient,
  type ModelRequest,
  type ModelTurn,
  TOOLS,
  runAgent,
  toMessages,
} from "@/lib/agent/loop";
import { createTestModel, parseRequest } from "@/lib/agent/test-model";

/** A model that plays back fixed turns and records what it was sent. */
function scripted(turns: ModelTurn[]): ModelClient & { requests: ModelRequest[] } {
  const requests: ModelRequest[] = [];
  let i = 0;
  return {
    name: "scripted",
    requests,
    async createTurn(req, { onText }) {
      requests.push(structuredClone(req));
      const t = turns[Math.min(i++, turns.length - 1)];
      for (const b of t.content) if (b.type === "text") onText((b as { text: string }).text);
      return t;
    },
  };
}
const use = (id: string, name: string, input: unknown): ContentBlock => ({ type: "tool_use", id, name, input });
const text = (t: string): ContentBlock => ({ type: "text", text: t });
const turn = (content: ContentBlock[], stopReason = "tool_use"): ModelTurn => ({ content, stopReason, usage: { input: 100, output: 10 } });

const ask = (q: string) => [{ role: "user" as const, text: q }];

describe("toMessages", () => {
  it("drops leading assistant turns and merges repeated roles", () => {
    expect(
      toMessages([
        { role: "assistant", text: "안녕하세요" },
        { role: "user", text: "a" },
        { role: "user", text: "b" },
        { role: "assistant", text: " " },
        { role: "assistant", text: "c" },
      ]),
    ).toEqual([
      { role: "user", content: "a\n\nb" },
      { role: "assistant", content: "c" },
    ]);
  });
});

describe("runAgent", () => {
  it("sends every tool result from one turn back together, then stops when the model answers", async () => {
    const model = scripted([
      turn([text("찾아볼게요."), use("a", "search_products", { category: "keyboard" }), use("b", "get_product", { slug: "tg-lite" })]),
      turn([text("TG-Lite를 추천해요.")], "end_turn"),
    ]);
    const events: AgentEvent[] = [];
    const r = await runAgent({ model, catalog: PRODUCTS, history: ask("키보드"), emit: (e) => events.push(e) });

    expect(r.reason).toBe("end");
    expect(r.turns).toBe(2);
    // second request: user, assistant(with both tool_use), user(with both tool_result)
    const second = model.requests[1].messages;
    expect(second).toHaveLength(3);
    const results = second[2].content as { type: string; tool_use_id: string }[];
    expect(results.map((b) => [b.type, b.tool_use_id])).toEqual([
      ["tool_result", "a"],
      ["tool_result", "b"],
    ]);
    expect(r.text).toBe("찾아볼게요.\n\nTG-Lite를 추천해요.");
    expect(events.filter((e) => e.type === "tool_end").map((e) => e.type === "tool_end" && e.ok)).toEqual([true, true]);
    expect(events.at(-1)).toMatchObject({ type: "done", reason: "end" });
  });

  it("returns tool errors to the model as is_error so it can correct itself", async () => {
    const model = scripted([
      turn([use("a", "check_variant", { slug: "tg-one", selection: { switch: "blue-clicky" } })]),
      turn([use("b", "show_recommendations", { items: [{ slug: "tg-one", selection: { switch: "blue-clicky" }, reason: "x" }] })]),
      turn([use("c", "show_recommendations", { items: [{ slug: "tg-one", selection: { switch: "cream-linear" }, reason: "x" }] })]),
      turn([text("완료")], "end_turn"),
    ]);
    const r = await runAgent({ model, catalog: PRODUCTS, history: ask("q"), emit: () => {} });
    const third = model.requests[2].messages.at(-1)!.content as { is_error?: boolean; content: string }[];
    expect(third[0].is_error).toBe(true);
    expect(third[0].content).toContain("품절");
    expect(r.cards).toHaveLength(1);
    expect(r.cards[0].selection.switch).toBe("cream-linear");
    expect(r.calls.map((c) => c.ok)).toEqual([true, false, true]);
  });

  it("stops at the turn limit even if the model keeps calling tools", async () => {
    const model = scripted([turn([use("x", "search_products", {})])]);
    const r = await runAgent({ model, catalog: PRODUCTS, history: ask("q"), emit: () => {}, limits: { maxTurns: 3 } });
    expect(r.reason).toBe("max_turns");
    expect(model.requests).toHaveLength(3);
  });

  it("stops when the token budget is spent", async () => {
    const model = scripted([turn([use("x", "search_products", {})])]);
    const r = await runAgent({ model, catalog: PRODUCTS, history: ask("q"), emit: () => {}, limits: { tokenBudget: 150 } });
    expect(r.reason).toBe("budget");
    expect(r.turns).toBe(2);
  });

  it("does not run a tool call cut off by max_tokens", async () => {
    const model = scripted([turn([use("x", "search_products", {})], "max_tokens")]);
    const r = await runAgent({ model, catalog: PRODUCTS, history: ask("q"), emit: () => {} });
    expect(r.reason).toBe("max_tokens");
    expect(r.calls).toHaveLength(0);
  });

  it("reports a refusal", async () => {
    const r = await runAgent({ model: scripted([turn([], "refusal")]), catalog: PRODUCTS, history: ask("q"), emit: () => {} });
    expect(r.reason).toBe("refusal");
  });

  it("stops before the next call once aborted", async () => {
    const ac = new AbortController();
    const model = scripted([turn([use("x", "search_products", {})])]);
    const r = await runAgent({
      model,
      catalog: PRODUCTS,
      history: ask("q"),
      signal: ac.signal,
      emit: (e) => e.type === "tool_end" && ac.abort(),
    });
    expect(r.reason).toBe("aborted");
    expect(model.requests).toHaveLength(1);
  });

  it("rejects a conversation that doesn't end with a question", async () => {
    await expect(
      runAgent({ model: scripted([]), catalog: PRODUCTS, history: [{ role: "user", text: "a" }, { role: "assistant", text: "b" }], emit: () => {} }),
    ).rejects.toThrow();
  });

  it("offers the model exactly the four read-only tools", () => {
    expect(TOOLS.map((t) => t.name)).toEqual(["search_products", "get_product", "check_variant", "show_recommendations"]);
  });
});

describe("test model", () => {
  it("parses budget, category, layout and quiet from Korean", () => {
    expect(parseRequest("15만 원 이하 조용한 키보드")).toEqual({ category: "keyboard", maxPrice: 150_000, layout: undefined, quiet: true });
    expect(parseRequest("텐키리스 30만원")).toMatchObject({ category: "keyboard", layout: "tkl", maxPrice: 300_000 });
    expect(parseRequest("50,000원 데스크 매트")).toMatchObject({ category: "deskmat", maxPrice: 50_000 });
    expect(parseRequest("75% 키보드")).toMatchObject({ layout: "75" });
  });

  it("goes search → recommend → answer through the real loop, within budget", async () => {
    const r = await runAgent({
      model: createTestModel(PRODUCTS, { delayMs: 0 }),
      catalog: PRODUCTS,
      history: ask("15만 원 이하 조용한 키보드 추천해줘"),
      emit: () => {},
    });
    expect(r.reason).toBe("end");
    expect(r.calls.map((c) => c.name)).toEqual(["search_products", "show_recommendations"]);
    expect(r.cards.map((c) => c.slug)).toEqual(["tg-lite"]);
    expect(r.cards[0].selection.switch).toBe("silent-linear");
    expect(r.cards[0].unitPrice).toBeLessThanOrEqual(150_000);
    expect(r.text).toContain("104,000원");
  });

  it("says so when nothing matches", async () => {
    const r = await runAgent({ model: createTestModel(PRODUCTS, { delayMs: 0 }), catalog: PRODUCTS, history: ask("1만 원 키보드"), emit: () => {} });
    expect(r.cards).toHaveLength(0);
    expect(r.text).toContain("찾지 못했어요");
  });
});

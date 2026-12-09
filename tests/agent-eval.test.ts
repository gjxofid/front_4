import { describe, expect, it } from "vitest";
import { PRODUCTS } from "@/data/products";
import { EVAL_CASES, type EvalCase, grade, pricesIn } from "@/lib/agent/eval";
import type { RunResult } from "@/lib/agent/loop";
import { buildRecommendations } from "@/lib/agent/tools";

function result(items: { slug: string; selection: Record<string, string> }[], text: string, toolText = ""): RunResult {
  const built = items.length ? buildRecommendations(PRODUCTS, { items: items.map((i) => ({ ...i, reason: "r" })) }) : { ok: true as const, cards: [] };
  if (!built.ok) throw new Error(built.errors.join());
  return {
    reason: "end",
    turns: 2,
    usage: { input: 0, output: 0 },
    text,
    cards: built.cards,
    calls: [{ name: "search_products", input: {}, ok: true }],
    messages: [{ role: "user", content: [{ type: "tool_result", tool_use_id: "a", content: toolText }] }],
  };
}
const quiet = EVAL_CASES.find((c) => c.id === "quiet-budget")!;

describe("pricesIn", () => {
  it("reads 원 and 만 원 amounts", () => {
    expect(pricesIn("104,000원이고 15만 원 예산, 3000 원")).toEqual([104_000, 3_000, 150_000]);
  });
});

describe("grade", () => {
  it("passes a correct answer", () => {
    const r = result([{ slug: "tg-lite", selection: { switch: "silent-linear" } }], "104,000원짜리 조합이에요.");
    expect(grade(quiet, r, PRODUCTS)).toEqual({ pass: true, issues: [] });
  });

  it("catches a card over budget and a switch that isn't quiet", () => {
    const r = result([{ slug: "tg-one", selection: { switch: "brown-tactile" } }], "추천해요.");
    const g = grade(quiet, r, PRODUCTS);
    expect(g.pass).toBe(false);
    expect(g.issues.join()).toContain("예산 초과");
    expect(g.issues.join()).toContain("조용한 스위치가 아님");
  });

  it("catches made-up prices and ratings in the text", () => {
    const r = result([{ slug: "tg-lite", selection: { switch: "silent-linear" } }], "99,000원으로 할인 중이고 별점 4.8점이에요.");
    const issues = grade(quiet, r, PRODUCTS).issues.join();
    expect(issues).toContain("근거 없는 가격 99,000원");
    expect(issues).toContain("금지된 표현");
  });

  it("allows prices that came from tools, the question or the shipping policy", () => {
    const r = result([{ slug: "tg-lite", selection: { switch: "silent-linear" } }], "89,000원부터 있고 104,000원 조합을 골랐어요. 5만 원 이상 무료배송.", '{"fromPrice":89000}');
    expect(grade(quiet, r, PRODUCTS).pass).toBe(true);
  });

  it("checks cards that should not exist and combined budgets", () => {
    const none: EvalCase = { id: "x", question: "q", expect: { noCards: true } };
    expect(grade(none, result([{ slug: "tg-lite", selection: {} }], "ok"), PRODUCTS).pass).toBe(false);
    const set = EVAL_CASES.find((c) => c.id === "set-total")!;
    const two = result([{ slug: "felt-deskmat", selection: {} }, { slug: "cloth-mousepad", selection: {} }], "ok");
    expect(grade(set, two, PRODUCTS).issues.join()).toContain("키보드 카드가 없음");
  });

  it("has 20 cases with unique ids", () => {
    expect(EVAL_CASES).toHaveLength(20);
    expect(new Set(EVAL_CASES.map((c) => c.id)).size).toBe(20);
  });
});

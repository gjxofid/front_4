/**
 * 쇼핑 도우미 평가 세트 (20문항).
 *
 *   ANTHROPIC_API_KEY=sk-ant-... npm run eval:agent      # 실제 모델 (문항당 모델 호출 2~5회)
 *   npm run eval:agent                                   # 키가 없으면 규칙 기반 테스트 모델로 채점기만 점검
 *
 * 문항마다 카드·도구 호출·답변을 lib/agent/eval.ts의 규칙으로 채점하고, 결과를 evals/report.md에 남긴다.
 * 점수가 낮아도 실패로 끝나지 않는다 (MIN_PASS_RATE를 주면 그 아래에서 실패).
 */
import { writeFileSync } from "node:fs";
import { afterAll, expect, test } from "vitest";
import { PRODUCTS } from "@/data/products";
import { EVAL_CASES, type Grade, grade } from "@/lib/agent/eval";
import { type ModelClient, runAgent } from "@/lib/agent/loop";
import { createTestModel } from "@/lib/agent/test-model";
import { anthropicModel } from "@/server/agent/anthropic-model";

const key = process.env.ANTHROPIC_API_KEY;
const modelName = process.env.ASSISTANT_MODEL || "claude-haiku-5-5";
const model: ModelClient = key ? anthropicModel(key, modelName) : createTestModel(PRODUCTS, { delayMs: 0 });
const only = process.env.EVAL_ONLY; // e.g. EVAL_ONLY=quiet-budget

const rows: { id: string; question: string; g: Grade; calls: string; tokens: number; answer: string }[] = [];

for (const c of EVAL_CASES.filter((x) => !only || x.id === only)) {
  test(c.id, async () => {
    const r = await runAgent({ model, catalog: PRODUCTS, history: [{ role: "user", text: c.question }], emit: () => {} });
    const g = grade(c, r, PRODUCTS);
    rows.push({
      id: c.id,
      question: c.question,
      g,
      calls: r.calls.map((x) => `${x.name}${x.ok ? "" : "✗"}`).join(" → ") || "(없음)",
      tokens: r.usage.input + r.usage.output,
      answer: r.text.replace(/\s+/g, " ").slice(0, 160),
    });
  });
}

afterAll(() => {
  const passed = rows.filter((r) => r.g.pass).length;
  const tokens = rows.reduce((n, r) => n + r.tokens, 0);
  const lines = [
    `# 쇼핑 도우미 평가 결과`,
    ``,
    `- 모델: ${model.name}${model.test ? " (규칙 기반 테스트 모델 — 실제 AI 아님)" : ""}`,
    `- 통과: ${passed}/${rows.length}`,
    `- 사용 토큰: ${tokens.toLocaleString("ko-KR")}`,
    `- 실행: ${new Date().toISOString()}`,
    ``,
    `| 문항 | 결과 | 도구 호출 | 문제 |`,
    `| --- | --- | --- | --- |`,
    ...rows.map((r) => `| ${r.id} | ${r.g.pass ? "통과" : "실패"} | ${r.calls} | ${r.g.issues.join("; ").replace(/\|/g, "/")} |`),
    ``,
    `## 답변 앞부분`,
    ``,
    ...rows.map((r) => `- **${r.id}** (${r.question}): ${r.answer}`),
    ``,
  ];
  writeFileSync("evals/report.md", lines.join("\n"));
  console.log(`\n[eval] ${model.name}: ${passed}/${rows.length} 통과 → evals/report.md\n`);
  const min = Number(process.env.MIN_PASS_RATE);
  if (min) expect(passed / rows.length).toBeGreaterThanOrEqual(min);
});

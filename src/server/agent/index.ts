import "server-only";
import { PRODUCTS } from "@/data/products";
import type { ModelClient } from "@/lib/agent/loop";
import { createTestModel } from "@/lib/agent/test-model";
import { anthropicModel } from "./anthropic-model";

export const DEFAULT_ASSISTANT_MODEL = "claude-haiku-5-5";

let cached: ModelClient | undefined;

/**
 * Real model when ANTHROPIC_API_KEY is set. The scripted test model only when there is no key and
 * ASSISTANT_TEST_MODEL=1 (CI, E2E, screenshots); the UI labels it "테스트 모델".
 */
export function assistantModel(): ModelClient | undefined {
  if (cached) return cached;
  const key = process.env.ANTHROPIC_API_KEY;
  if (key) cached = anthropicModel(key, process.env.ASSISTANT_MODEL || DEFAULT_ASSISTANT_MODEL);
  else if (process.env.ASSISTANT_TEST_MODEL === "1") cached = createTestModel(PRODUCTS);
  return cached;
}

import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/** `npm run eval:agent` — runs the assistant evaluation set (real model when ANTHROPIC_API_KEY is set). */
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["evals/**/*.eval.ts"], environment: "node", testTimeout: 120_000, fileParallelism: false },
});

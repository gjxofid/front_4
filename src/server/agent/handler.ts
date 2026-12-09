import { z } from "zod";
import { type CounterStore, clientIp, createRateLimit, createUpstreamQuota, memoryStore } from "@/kit/api-proxy";
import { defineRoute, errors } from "@/kit/validation";
import { type AgentEvent, type AgentLimits, type ModelClient, runAgent } from "@/lib/agent/loop";
import type { Product } from "@/lib/types";
import { describeModelError } from "./anthropic-model";

export const MAX_QUESTION_CHARS = 500;
export const MAX_HISTORY = 10;

const bodySchema = z
  .object({
    messages: z
      .array(
        z.object({
          role: z.enum(["user", "assistant"]),
          // earlier answers can be longer than a question
          text: z.string().max(2000),
        }),
      )
      .min(1)
      .max(MAX_HISTORY),
  })
  .refine((b) => b.messages.at(-1)?.role === "user", { message: "마지막 메시지는 질문이어야 합니다.", path: ["messages"] })
  .refine((b) => (b.messages.at(-1)?.text.trim().length ?? 0) > 0, { message: "질문을 입력해 주세요.", path: ["messages"] })
  .refine((b) => (b.messages.at(-1)?.text.length ?? 0) <= MAX_QUESTION_CHARS, {
    message: `질문은 ${MAX_QUESTION_CHARS}자까지 쓸 수 있어요.`,
    path: ["messages"],
  });

export interface AssistantDeps {
  /** undefined when the assistant is switched off (no API key and no test model) */
  getModel: () => ModelClient | undefined;
  catalog: Product[];
  /** requests per IP per hour */
  perIpPerHour?: number;
  /** real-model requests per server instance per day (KST), a cost backstop */
  perDay?: number;
  limits?: Partial<AgentLimits>;
  store?: CounterStore;
  log?: (...args: unknown[]) => void;
}

/**
 * POST /api/assistant — runs the agent and streams its progress as NDJSON (one AgentEvent per line).
 * Built as a factory so tests can call it with the scripted model and a fresh rate-limit store.
 */
export function createAssistantHandler(deps: AssistantDeps) {
  const store = deps.store ?? memoryStore();
  const perIp = createRateLimit("assistant", { store, limit: deps.perIpPerHour ?? 20, windowMs: 3600_000 });
  const daily = createUpstreamQuota("assistant-model", { store, limit: deps.perDay ?? 500 });
  const log = deps.log ?? console.error;

  return defineRoute({ body: bodySchema, maxBodyBytes: 32 * 1024 }, async ({ req, body }) => {
    const model = deps.getModel();
    if (!model) throw errors.notFound();
    const rl = await perIp.check(clientIp(req));
    if (!model.test) await daily.take();

    // stop the model when the shopper presses 중지 or closes the page
    const abort = new AbortController();
    req.signal?.addEventListener("abort", () => abort.abort(), { once: true });

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: AgentEvent) => {
          if (abort.signal.aborted && event.type !== "done") return;
          try {
            controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
          } catch {
            // the client went away; nothing left to send to
          }
        };
        try {
          await runAgent({ model, catalog: deps.catalog, history: body.messages, emit: send, signal: abort.signal, limits: deps.limits });
        } catch (err) {
          log("[assistant]", err);
          send({ type: "error", message: describeModelError(err) });
        } finally {
          try {
            controller.close();
          } catch {
            // already closed by a cancel
          }
        }
      },
      cancel() {
        abort.abort();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Accel-Buffering": "no",
        ...rl.headers,
      },
    });
  });
}

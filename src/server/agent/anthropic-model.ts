import Anthropic from "@anthropic-ai/sdk";
import type { ContentBlock, ModelClient } from "@/lib/agent/loop";

/*
 * The real model behind the shopping assistant. Only this file knows about the Anthropic SDK;
 * the loop sees the small ModelClient interface. Server-only: it reads the API key.
 * (No "server-only" import so the evaluation script can run it from Node as well.)
 */
export function anthropicModel(apiKey: string, model: string): ModelClient {
  const client = new Anthropic({ apiKey, maxRetries: 2, timeout: 30_000 });
  return {
    name: model,
    async createTurn(req, { signal, onText }) {
      const stream = client.messages.stream(
        {
          model,
          max_tokens: req.maxTokens,
          system: req.system,
          // our message shapes are a subset of the SDK's MessageParam
          messages: req.messages as Anthropic.MessageParam[],
          tools: req.tools as Anthropic.Tool[],
        },
        { signal },
      );
      stream.on("text", (delta) => onText(delta));
      const message = await stream.finalMessage();
      return {
        content: message.content as unknown as ContentBlock[],
        stopReason: message.stop_reason ?? "end_turn",
        usage: { input: message.usage.input_tokens, output: message.usage.output_tokens },
      };
    },
  };
}

/** Error text a shopper can act on, without leaking details. */
export function describeModelError(err: unknown): string {
  if (err instanceof Anthropic.RateLimitError) return "AI 서버 요청이 많아요. 잠시 후 다시 시도해 주세요.";
  if (err instanceof Anthropic.AuthenticationError) return "도우미 설정에 문제가 있어요. (API 키 확인 필요)";
  if (err instanceof Anthropic.APIConnectionError) return "AI 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.";
  if (err instanceof Anthropic.InternalServerError) return "AI 서버가 잠시 응답하지 않아요. 다시 시도해 주세요.";
  return "답변을 만드는 중 문제가 생겼어요. 다시 시도해 주세요.";
}

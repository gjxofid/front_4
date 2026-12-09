import type { Product } from "../types";
import { SYSTEM_PROMPT, TOOL_LABELS } from "./prompt";
import { TOOL_DESCRIPTIONS, TOOL_NAMES, type RecommendationCard, runTool, toolJsonSchema } from "./tools";

/*
 * The agent loop, written by hand (no SDK tool runner) so every step is visible:
 *
 *   ask the model → it answers with text and/or tool calls
 *   → run every tool call, send all results back in ONE user message
 *   → ask again … until the model stops calling tools or a limit is hit.
 *
 * The model is injected (ModelClient), so tests and CI run a scripted model without an API key.
 */

// ---------- message shapes (the subset of the Anthropic Messages API we use) ----------

export interface TextBlock {
  type: "text";
  text: string;
}
export interface ToolUseBlock {
  type: "tool_use";
  id: string;
  name: string;
  input: unknown;
}
export interface ToolResultBlock {
  type: "tool_result";
  tool_use_id: string;
  content: string;
  is_error?: boolean;
}
/** Anything else the model returns (e.g. thinking) is passed back untouched. */
export type ContentBlock = TextBlock | ToolUseBlock | { type: string; [key: string]: unknown };

export interface AgentMessage {
  role: "user" | "assistant";
  content: string | Array<ContentBlock | ToolResultBlock>;
}

export interface ToolDefinition {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

export interface ModelTurn {
  content: ContentBlock[];
  /** "tool_use" | "end_turn" | "max_tokens" | "refusal" | … */
  stopReason: string;
  usage: { input: number; output: number };
}

export interface ModelRequest {
  system: string;
  messages: AgentMessage[];
  tools: ToolDefinition[];
  maxTokens: number;
}

export interface ModelClient {
  /** model id shown in the UI */
  name: string;
  /** true for the scripted test model, so the UI can say so */
  test?: boolean;
  createTurn(req: ModelRequest, opts: { signal?: AbortSignal; onText: (delta: string) => void }): Promise<ModelTurn>;
}

// ---------- events streamed to the browser ----------

export type DoneReason = "end" | "max_turns" | "max_tokens" | "budget" | "refusal" | "aborted";

export type AgentEvent =
  | { type: "start"; model: string; test: boolean }
  | { type: "tool_start"; id: string; name: string; label: string }
  | { type: "tool_end"; id: string; name: string; ok: boolean; summary: string }
  | { type: "text"; delta: string }
  | { type: "cards"; cards: RecommendationCard[] }
  | { type: "done"; reason: DoneReason; turns: number; usage: { input: number; output: number } }
  | { type: "error"; message: string };

export interface AgentLimits {
  /** model calls per request */
  maxTurns: number;
  /** output tokens per model call */
  maxTokens: number;
  /** input + output tokens across the whole request */
  tokenBudget: number;
}

export const DEFAULT_LIMITS: AgentLimits = { maxTurns: 6, maxTokens: 1024, tokenBudget: 40_000 };

export interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}

export const TOOLS: ToolDefinition[] = TOOL_NAMES.map((name) => ({
  name,
  description: TOOL_DESCRIPTIONS[name],
  input_schema: toolJsonSchema(name),
}));

const isToolUse = (b: ContentBlock): b is ToolUseBlock => b.type === "tool_use";
const isText = (b: ContentBlock): b is TextBlock => b.type === "text";

/**
 * Previous chat turns arrive from the browser as plain text only (never tool blocks, which a
 * client could forge). The API wants the conversation to start with the user and alternate.
 */
export function toMessages(history: ChatTurn[]): AgentMessage[] {
  const out: AgentMessage[] = [];
  for (const turn of history) {
    const text = turn.text.trim();
    if (!text) continue;
    if (out.length === 0 && turn.role !== "user") continue;
    const last = out.at(-1);
    if (last && last.role === turn.role) last.content = `${last.content as string}\n\n${text}`;
    else out.push({ role: turn.role, content: text });
  }
  return out;
}

export interface RunOptions {
  model: ModelClient;
  catalog: Product[];
  history: ChatTurn[];
  emit: (event: AgentEvent) => void;
  signal?: AbortSignal;
  limits?: Partial<AgentLimits>;
  system?: string;
}

export interface RunResult {
  reason: DoneReason;
  turns: number;
  usage: { input: number; output: number };
  text: string;
  cards: RecommendationCard[];
  /** tool calls in order, for evaluation */
  calls: { name: string; input: unknown; ok: boolean }[];
  messages: AgentMessage[];
}

export async function runAgent(opts: RunOptions): Promise<RunResult> {
  const limits = { ...DEFAULT_LIMITS, ...opts.limits };
  const messages = toMessages(opts.history);
  const usage = { input: 0, output: 0 };
  const calls: RunResult["calls"] = [];
  let text = "";
  let cards: RecommendationCard[] = [];
  let turns = 0;

  const emitText = (delta: string) => {
    text += delta;
    opts.emit({ type: "text", delta });
  };
  const finish = (reason: DoneReason): RunResult => {
    opts.emit({ type: "done", reason, turns, usage: { ...usage } });
    return { reason, turns, usage: { ...usage }, text, cards, calls, messages };
  };

  if (messages.at(-1)?.role !== "user") throw new Error("마지막 메시지는 사용자 질문이어야 합니다.");
  opts.emit({ type: "start", model: opts.model.name, test: !!opts.model.test });

  while (turns < limits.maxTurns) {
    if (opts.signal?.aborted) return finish("aborted");
    turns += 1;

    // separate text from different turns with a blank line
    let startedText = false;
    const onText = (delta: string) => {
      if (!startedText && text.length > 0) emitText("\n\n");
      startedText = true;
      emitText(delta);
    };

    let turn: ModelTurn;
    try {
      turn = await opts.model.createTurn(
        { system: opts.system ?? SYSTEM_PROMPT, messages, tools: TOOLS, maxTokens: limits.maxTokens },
        { signal: opts.signal, onText },
      );
    } catch (err) {
      if (opts.signal?.aborted) return finish("aborted");
      throw err;
    }
    usage.input += turn.usage.input;
    usage.output += turn.usage.output;
    // the whole assistant message goes back as-is, so the next turn sees its own tool calls
    messages.push({ role: "assistant", content: turn.content });

    // models that don't stream text (tests, some fallbacks) still show their answer
    if (!startedText) {
      const whole = turn.content.filter(isText).map((b) => b.text).join("");
      if (whole) onText(whole);
    }

    if (turn.stopReason === "refusal") return finish("refusal");
    const toolUses = turn.content.filter(isToolUse);
    if (turn.stopReason === "max_tokens") return finish("max_tokens");
    if (turn.stopReason !== "tool_use" || toolUses.length === 0) return finish("end");
    if (usage.input + usage.output > limits.tokenBudget) return finish("budget");

    // run every call from this turn; all results go back together in one user message
    const results: ToolResultBlock[] = toolUses.map((use) => {
      opts.emit({ type: "tool_start", id: use.id, name: use.name, label: TOOL_LABELS[use.name] ?? use.name });
      const run = runTool(opts.catalog, use.name, use.input);
      calls.push({ name: use.name, input: use.input, ok: run.result.ok });
      opts.emit({ type: "tool_end", id: use.id, name: use.name, ok: run.result.ok, summary: run.summary });
      if (run.cards) {
        cards = run.cards;
        opts.emit({ type: "cards", cards: run.cards });
      }
      return run.result.ok
        ? { type: "tool_result", tool_use_id: use.id, content: JSON.stringify(run.result.data) }
        : { type: "tool_result", tool_use_id: use.id, content: run.result.error, is_error: true };
    });
    messages.push({ role: "user", content: results });
  }
  return finish("max_turns");
}

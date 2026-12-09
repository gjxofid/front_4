import { CATEGORY_LABELS, type Category, type KeyboardLayout, type Product, type Selection } from "../types";
import type { AgentMessage, ContentBlock, ModelClient, ModelTurn, ToolResultBlock, ToolUseBlock } from "./loop";
import { cheapestBuyable, checkVariant, type SearchItem } from "./tools";

/*
 * A scripted, rule-based stand-in for the real model. It is NOT an AI: it reads a budget,
 * a category, a layout and "quiet" from the question with regular expressions, then calls the
 * same tools in a fixed order. Used by CI and E2E (no API key there) and shown as "테스트 모델".
 */

export interface ParsedRequest {
  category?: Category;
  maxPrice?: number;
  layout?: KeyboardLayout;
  quiet: boolean;
}

export function parseRequest(text: string): ParsedRequest {
  let rest = text;
  let maxPrice: number | undefined;
  const man = rest.match(/(\d+(?:\.\d+)?)\s*만\s*원?/);
  const won = rest.match(/(\d{1,3}(?:,\d{3})+|\d{4,})\s*원/);
  if (man) {
    maxPrice = Math.round(Number(man[1]) * 10_000);
    rest = rest.replace(man[0], " ");
  } else if (won) {
    maxPrice = Number(won[1].replace(/,/g, ""));
    rest = rest.replace(won[0], " ");
  }

  let category: Category | undefined;
  if (/키캡/.test(rest)) category = "keycaps";
  else if (/매트|마우스\s*패드|장패드/.test(rest)) category = "deskmat";
  else if (/손목|받침|케이블/.test(rest)) category = "accessory";
  else if (/키보드|텐키리스|배열/.test(rest)) category = "keyboard";

  let layout: KeyboardLayout | undefined;
  if (/텐키리스|tkl|87\s*키/i.test(rest)) layout = "tkl";
  else if (/75\s*%?/.test(rest)) layout = "75";
  else if (/65\s*%?/.test(rest)) layout = "65";

  return { category, maxPrice, layout, quiet: /조용|저소음|사무실|소음/.test(rest) };
}

const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;

function lastUserText(messages: AgentMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.role === "user" && typeof m.content === "string") return m.content;
  }
  return "";
}

/** Tool calls and results since the last plain-text user question. */
function stepsSinceQuestion(messages: AgentMessage[]): { use: ToolUseBlock; result: ToolResultBlock }[] {
  const out: { use: ToolUseBlock; result: ToolResultBlock }[] = [];
  let start = 0;
  messages.forEach((m, i) => {
    if (m.role === "user" && typeof m.content === "string") start = i + 1;
  });
  const uses = new Map<string, ToolUseBlock>();
  for (const m of messages.slice(start)) {
    if (typeof m.content === "string") continue;
    for (const b of m.content) {
      if (b.type === "tool_use") uses.set((b as ToolUseBlock).id, b as ToolUseBlock);
      if (b.type === "tool_result") {
        const r = b as ToolResultBlock;
        const use = uses.get(r.tool_use_id);
        if (use) out.push({ use, result: r });
      }
    }
  }
  return out;
}

function quietSelection(product: Product, req: ParsedRequest): Selection {
  const base = cheapestBuyable(product, req.layout)?.selection ?? {};
  if (!req.quiet) return base;
  const switches = product.optionGroups.find((g) => g.id === "switch")?.choices ?? [];
  // "저소음" beats a softer "조용한" description
  const quiet = switches.find((c) => /저소음/.test(c.note ?? "")) ?? switches.find((c) => /조용/.test(c.note ?? ""));
  if (!quiet) return base;
  const v = checkVariant([product], { slug: product.slug, selection: { ...base, switch: quiet.id } });
  if (v?.ok && (req.maxPrice === undefined || v.unitPrice <= req.maxPrice)) return v.selection;
  return base;
}

export function createTestModel(catalog: Product[], opts: { delayMs?: number } = {}): ModelClient {
  const delay = opts.delayMs ?? 12;
  let seq = 0;
  const id = () => `test_${++seq}`;

  const sleep = (ms: number, signal?: AbortSignal) =>
    new Promise<void>((resolve, reject) => {
      if (signal?.aborted) return reject(new Error("aborted"));
      const t = setTimeout(resolve, ms);
      signal?.addEventListener("abort", () => (clearTimeout(t), reject(new Error("aborted"))), { once: true });
    });

  const say = async (text: string, onText: (d: string) => void, signal?: AbortSignal): Promise<ModelTurn> => {
    // stream in small pieces like a real model would
    for (let i = 0; i < text.length; i += 6) {
      if (delay > 0) await sleep(delay, signal);
      onText(text.slice(i, i + 6));
    }
    return { content: [{ type: "text", text }], stopReason: "end_turn", usage: { input: 0, output: Math.ceil(text.length / 2) } };
  };
  const call = (name: string, input: unknown): ModelTurn => ({
    content: [{ type: "tool_use", id: id(), name, input } as ContentBlock],
    stopReason: "tool_use",
    usage: { input: 0, output: 20 },
  });

  return {
    name: "test-model",
    test: true,
    async createTurn(req, { signal, onText }) {
      if (delay > 0) await sleep(delay * 5, signal);
      const question = lastUserText(req.messages);
      const parsed = parseRequest(question);
      const steps = stepsSinceQuestion(req.messages);
      const last = steps.at(-1);

      if (!last) {
        if (!parsed.category && parsed.maxPrice === undefined && !parsed.layout && !parsed.quiet) {
          return say(
            "테스트 모델은 예산·종류·배열·조용함 같은 조건만 알아들어요. 예: '15만 원 이하 조용한 키보드 추천해줘'",
            onText,
            signal,
          );
        }
        return call("search_products", {
          ...(parsed.category ? { category: parsed.category } : {}),
          ...(parsed.maxPrice !== undefined ? { maxPrice: parsed.maxPrice } : {}),
          ...(parsed.layout ? { layout: parsed.layout } : {}),
        });
      }

      if (last.use.name === "search_products") {
        if (last.result.is_error) return say(`검색 중 문제가 생겼어요: ${last.result.content}`, onText, signal);
        const found = JSON.parse(last.result.content) as { items: SearchItem[] };
        const picks = found.items.filter((i) => i.inStock).slice(0, 2);
        if (picks.length === 0) {
          const what = parsed.category ? `${CATEGORY_LABELS[parsed.category]} 상품` : "상품";
          return say(`조건에 맞는 ${what}을 찾지 못했어요. 예산이나 배열 조건을 조금 넓혀 보시겠어요?`, onText, signal);
        }
        return call("show_recommendations", {
          items: picks.map((p) => {
            const product = catalog.find((x) => x.slug === p.slug)!;
            return { slug: p.slug, selection: quietSelection(product, parsed), reason: `${p.tagline}` };
          }),
        });
      }

      if (last.use.name === "show_recommendations") {
        if (last.result.is_error) return say(`추천 조합을 만들지 못했어요: ${last.result.content}`, onText, signal);
        const shown = JSON.parse(last.result.content) as { cards: { name: string; unitPrice: number }[] };
        const cheapest = Math.min(...shown.cards.map((c) => c.unitPrice));
        const budget = parsed.maxPrice !== undefined ? `${won(parsed.maxPrice)} 예산 안에서 ` : "";
        return say(
          `${budget}조건에 맞는 조합 ${shown.cards.length}개를 카드로 골라 두었어요. 가장 저렴한 조합은 ${won(cheapest)}이에요. 마음에 드는 카드에서 장바구니 담기를 눌러 주세요.`,
          onText,
          signal,
        );
      }

      return say("다시 한 번 조건을 알려 주세요.", onText, signal);
    },
  };
}

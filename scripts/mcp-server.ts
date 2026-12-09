/**
 * 타건소 MCP 서버 (stdio). 쇼핑 도우미와 같은 도구를 Claude Desktop·Claude Code 같은 MCP 클라이언트에 공개한다.
 *
 *   npm run mcp            # 직접 실행 (클라이언트가 실행해 주므로 보통은 등록만 하면 됨)
 *
 * Claude Code:    claude mcp add tageonso -- npm --prefix /절대경로/front_4 run -s mcp
 * Claude Desktop: claude_desktop_config.json의 mcpServers에
 *   "tageonso": { "command": "npm", "args": ["--prefix", "/절대경로/front_4", "run", "-s", "mcp"] }
 *
 * 읽기 전용 도구 3개만 공개한다 (추천 카드 표시는 웹 화면 전용). 상품 데이터는 지어낸 가상 상품이다.
 * stdout은 MCP 메시지 전용이므로 로그는 stderr로만 쓴다.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { PRODUCTS } from "../src/data/products.ts";
import { TOOL_DESCRIPTIONS, productInput, runTool, searchInput, variantInput } from "../src/lib/agent/tools.ts";

const server = new McpServer({ name: "tageonso", version: "1.0.0" });

const TOOLS = [
  { name: "search_products", title: "상품 검색", schema: searchInput },
  { name: "get_product", title: "상품 상세", schema: productInput },
  { name: "check_variant", title: "옵션 조합 가격·재고", schema: variantInput },
] as const;

for (const t of TOOLS) {
  server.registerTool(
    t.name,
    {
      title: t.title,
      description: `${TOOL_DESCRIPTIONS[t.name]} (포트폴리오용 가상 쇼핑몰 '타건소'의 지어낸 상품 데이터)`,
      inputSchema: t.schema,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (args: unknown) => {
      const run = runTool(PRODUCTS, t.name, args);
      return run.result.ok
        ? { content: [{ type: "text" as const, text: JSON.stringify(run.result.data, null, 2) }] }
        : { content: [{ type: "text" as const, text: run.result.error }], isError: true };
    },
  );
}

await server.connect(new StdioServerTransport());
console.error("[tageonso-mcp] ready (stdio)");

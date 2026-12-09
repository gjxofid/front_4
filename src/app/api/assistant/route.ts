import { PRODUCTS } from "@/data/products";
import { assistantModel } from "@/server/agent";
import { createAssistantHandler } from "@/server/agent/handler";

// a few model calls with tools; well under a minute in practice
export const maxDuration = 60;

/** 쇼핑 도우미: 질문을 받아 에이전트를 돌리고 진행 상황을 NDJSON으로 스트리밍한다. */
export const POST = createAssistantHandler({
  getModel: assistantModel,
  catalog: PRODUCTS,
  perIpPerHour: Number(process.env.ASSISTANT_RATE_LIMIT) || 20,
});

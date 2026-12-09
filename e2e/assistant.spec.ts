import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// The assistant only exists in builds with ANTHROPIC_API_KEY or ASSISTANT_TEST_MODEL=1.
// CI builds with the scripted test model, so no API key or cost is involved.
test.skip(process.env.ASSISTANT_TEST_MODEL !== "1", "assistant is off in this build");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "쇼핑 도우미 열기" }).click();
  await expect(page.getByRole("dialog", { name: "쇼핑 도우미" })).toBeVisible();
});

test("recommends within budget and adds to the cart only when the shopper presses the button", async ({ page }) => {
  const dialog = page.getByRole("dialog", { name: "쇼핑 도우미" });
  await dialog.getByRole("button", { name: "15만 원 이하로 조용한 키보드 추천해줘" }).click();

  await expect(dialog.getByText("상품 검색 · 1개 찾음")).toBeVisible();
  const card = dialog.getByRole("article", { name: "TG-Lite 입문 키보드" });
  await expect(card).toContainText("사일런트 리니어");
  await expect(card).toContainText("104,000원");
  await expect(dialog.getByText("테스트 모델")).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "답변 완료, 추천 1개" })).toBeAttached();

  // recommending did not touch the cart
  await expect(page.getByRole("button", { name: "장바구니, 0개 담김" })).toBeAttached();
  await card.getByRole("button", { name: "장바구니 담기" }).click();
  await expect(card.getByText("장바구니에 1개 담았어요")).toBeVisible();
  await card.getByRole("button", { name: "장바구니 보기" }).click();
  await expect(page.getByRole("dialog", { name: /장바구니/ })).toContainText("사일런트 리니어");
});

test("상세 보기 opens the product with the recommended options chosen", async ({ page }) => {
  const dialog = page.getByRole("dialog", { name: "쇼핑 도우미" });
  await dialog.getByRole("button", { name: "15만 원 이하로 조용한 키보드 추천해줘" }).click();
  await dialog.getByRole("article", { name: "TG-Lite 입문 키보드" }).getByRole("link", { name: "상세 보기" }).click();
  await expect(page).toHaveURL(/\/products\/tg-lite\?switch=silent-linear$/);
  await expect(page.getByRole("radio", { name: /사일런트 리니어/ })).toBeChecked();
  await expect(page.getByRole("button", { name: /담기 · 104,000원/ })).toBeVisible();
});

test("follow-up questions keep the conversation and the composer sends on Enter", async ({ page }) => {
  const dialog = page.getByRole("dialog", { name: "쇼핑 도우미" });
  const input = dialog.getByLabel("도우미에게 질문");
  await input.fill("5만 원 이하 데스크 매트");
  await input.press("Enter");
  await expect(page.getByRole("status").filter({ hasText: /답변 완료/ })).toBeAttached();
  await input.fill("1만 원 키보드");
  await input.press("Enter");
  await expect(dialog.getByText("찾지 못했어요")).toBeVisible();
  await expect(dialog.getByRole("region")).toHaveCount(2);

  await dialog.getByRole("button", { name: "새 대화 시작" }).click();
  await expect(dialog.getByRole("button", { name: "15만 원 이하로 조용한 키보드 추천해줘" })).toBeVisible();
});

test("the shopper can stop an answer", async ({ page }) => {
  const dialog = page.getByRole("dialog", { name: "쇼핑 도우미" });
  await dialog.getByRole("button", { name: "텐키리스 키보드 중에 가장 싼 조합은?" }).click();
  await dialog.getByRole("button", { name: "답변 중지" }).click();
  await expect(dialog.getByRole("region").getByText("중지했어요.")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "보내기" })).toBeVisible();
});

test("the open assistant has no WCAG A/AA violations", async ({ page }) => {
  await page.getByRole("dialog", { name: "쇼핑 도우미" }).getByRole("button", { name: "5만 원 이하 데스크 매트 보여줘" }).click();
  await expect(page.getByRole("status").filter({ hasText: /답변 완료/ })).toBeAttached();
  const { violations } = await new AxeBuilder({ page }).include("dialog").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
});

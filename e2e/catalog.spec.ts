import { expect, test } from "@playwright/test";

test("list state lives in the URL and survives back/forward", async ({ page }) => {
  await page.goto("/products");
  await expect(page.getByRole("status").filter({ hasText: "개 상품" })).toHaveText("11개 상품");

  await page.getByRole("navigation", { name: "카테고리" }).getByRole("link", { name: "키캡" }).click();
  await expect(page).toHaveURL(/category=keycaps/);
  await expect(page.getByRole("status").filter({ hasText: "개 상품" })).toHaveText("2개 상품");

  await page.goto("/products");
  await page.getByLabel("상품 검색").fill("크림 올리브");
  await page.getByLabel("상품 검색").press("Enter");
  await expect(page).toHaveURL(/q=/);
  await expect(page.getByRole("status").filter({ hasText: "검색 결과" })).toContainText("4개 상품");

  await page.goBack();
  await expect(page.getByRole("status").filter({ hasText: "개 상품" })).toHaveText("11개 상품");
});

test("unknown pages answer 404", async ({ page }) => {
  const res = await page.goto("/does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("페이지를 찾을 수 없어요");
});

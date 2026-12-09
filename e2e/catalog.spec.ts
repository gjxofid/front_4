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

test("a product link can carry chosen options, and cart lines link back to their own options", async ({ page }) => {
  await page.goto("/products/tg-one?layout=tkl&switch=silent-linear");
  await expect(page.getByRole("radio", { name: /텐키리스/ })).toBeChecked();
  await expect(page.getByRole("radio", { name: /사일런트 리니어/ })).toBeChecked();
  // 189,000 + 40,000 (텐키리스) + 15,000 (사일런트 리니어)
  await expect(page.getByRole("button", { name: /담기 · 244,000원/ })).toBeVisible();

  // a broken or old link still opens the page with defaults
  await page.goto("/products/tg-one?switch=nope&color=red");
  await expect(page.getByRole("button", { name: /담기 · 189,000원/ })).toBeVisible();

  // cart line → product page with the same options
  await page.goto("/products/tg-one?housing=sand");
  await page.getByRole("button", { name: /담기/ }).click();
  await page.getByRole("button", { name: "장바구니 보기" }).click();
  await page.getByRole("dialog", { name: /장바구니/ }).getByRole("link", { name: "TG-One 커스텀 키보드" }).click();
  await expect(page).toHaveURL(/\/products\/tg-one\?housing=sand$/);
  await expect(page.getByRole("radio", { name: /샌드/ })).toBeChecked();
});

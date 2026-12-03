import { expect, test } from "@playwright/test";

test("build a keyboard, buy it, find the order in the account page", async ({ page }) => {
  await page.goto("/products/tg-one");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("TG-One 커스텀 키보드");

  // pick options; a low-profile switch pulls the matching keycaps in with it
  await page.getByText("75%", { exact: true }).click();
  await page.getByText("로우 프로파일 리니어").click();
  await expect(page.getByText("키캡도 '로우 그래파이트'로 바꿨어요")).toBeVisible();
  await expect(page.getByRole("radio", { name: /로우 그래파이트/ })).toBeChecked();
  // 189,000 + 20,000 (75%) + 12,000 (switch) + 9,000 (keycaps)
  await expect(page.getByRole("button", { name: /담기 · 230,000원/ })).toBeVisible();

  await page.getByRole("button", { name: /담기/ }).click();
  await expect(page.getByRole("button", { name: /^장바구니, 1개 담김/ })).toBeVisible();

  await page.getByRole("button", { name: "장바구니 보기" }).click();
  const drawer = page.getByRole("dialog", { name: /장바구니/ });
  await expect(drawer.getByText("75% · 로우 프로파일 리니어 · 로우 그래파이트 · 실버")).toBeVisible();
  await drawer.getByRole("link", { name: "주문하기" }).click();

  // an empty form explains what is missing and moves focus to the explanation
  await page.getByRole("button", { name: /가상 결제하기/ }).click();
  const summary = page.locator("main [role=alert]");
  await expect(summary).toContainText("5개 항목을 확인해 주세요");
  await expect(summary).toBeFocused();

  await page.getByRole("button", { name: "예시 정보로 채우기" }).click();
  await expect(summary).toHaveCount(0);
  await page.getByRole("button", { name: /230,000원 가상 결제하기/ }).click();

  await expect(page).toHaveURL(/\/orders\/complete\?id=TG-\d{6}-[A-Z0-9]{4}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("가상 주문이 완료됐어요");
  await expect(page.getByText("010-****-5678")).toBeVisible();
  await expect(page.getByRole("button", { name: /^장바구니, 0개 담김/ })).toBeVisible();

  // the order shows up after a demo login
  await page.goto("/login");
  await page.getByLabel(/닉네임/).fill("E2E");
  await page.getByRole("button", { name: "데모 계정으로 시작하기" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole("tab", { name: /주문 내역 1/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("TG-One 커스텀 키보드")).toBeVisible();
});

test("stock limits what the cart can hold", async ({ page }) => {
  await page.goto("/products/tg-one");
  await page.getByRole("radio", { name: /크림 올리브/ }).check({ force: true }); // 6 left
  const plus = page.getByRole("button", { name: "하나 더하기" }).first();
  for (let i = 0; i < 8; i++) if (await plus.isEnabled()) await plus.click();
  await expect(plus).toBeDisabled();
  await expect(page.getByRole("group", { name: /수량/ }).locator("output")).toHaveText("6");
  await page.getByRole("button", { name: /담기 · / }).click();
  await expect(page.getByRole("button", { name: /^장바구니, 6개 담김/ })).toBeVisible();

  // nothing more fits
  await page.getByRole("button", { name: /담기 · / }).click();
  await expect(page.getByText("더 담을 수 없어요")).toBeVisible();
});

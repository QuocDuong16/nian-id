import { expect, test } from "@playwright/test";

test("renders database-backed bilingual portfolio", async ({ page }) => {
  await page.goto("/vi");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator(".loader")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Dự án", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "EN" }).click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.getByRole("button", { name: "Work", exact: true })).toBeVisible();
});

test("opens the honest contact form", async ({ page }) => {
  await page.goto("/en");
  await page.locator(".main-nav").getByRole("button", { name: "Contact" }).click();
  await expect(page.getByRole("dialog", { name: "Chat with Nian" })).toContainText("not a chatbot");
});

test("redirects anonymous admin visitors to login", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.getByRole("heading", { name: "Portfolio CMS" })).toBeVisible();
});

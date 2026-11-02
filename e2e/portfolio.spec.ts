import { expect, test, type Page } from "@playwright/test";

async function waitForScene(page: Page) {
  await expect(page.locator(".atlas")).toHaveAttribute("data-scene-state", "ready", {
    timeout: 30_000,
  });
}

test("renders the database-backed atlas and project ledger", async ({ page }) => {
  await page.goto("/vi");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await waitForScene(page);
  await expect(page.locator(".ledger-row")).toHaveCount(5);
  await expect(page.locator(".ledger-row").first()).toContainText("Nian Home");
  await expect(page.getByRole("link", { name: "EN" })).toBeVisible();
});

test("selects a project, shows its dossier and closes with Escape", async ({ page }) => {
  await page.goto("/vi");
  await waitForScene(page);
  await page.locator(".ledger-row").first().click();
  const dossier = page.locator(".project-dossier");
  await expect(dossier).toBeVisible();
  await expect(dossier.locator("h2")).toHaveText("Nian Home");
  await expect(dossier.getByRole("link", { name: /Xem case study/ })).toHaveAttribute(
    "href",
    "/vi/work/nian-home",
  );
  await page.keyboard.press("Escape");
  await expect(dossier).toHaveCount(0);
});

test("switches locale without losing the route", async ({ page }) => {
  await page.goto("/vi");
  await page.getByRole("link", { name: "EN" }).click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Ideas");
  await expect(page.locator(".ledger-head h2")).toHaveText("Selected work");
});

test("opens the contact sheet, traps focus and restores it on Escape", async ({ page }) => {
  await page.goto("/en");
  const contactButton = page.locator(".atlas-nav").getByRole("button", { name: "Contact" });
  await contactButton.click();
  const dialog = page.getByRole("dialog", { name: "Talk to Nian" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("not a chatbot");
  await expect(dialog).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(contactButton).toBeFocused();
});

test("keeps the typed message when the send fails", async ({ page }) => {
  await page.route("**/api/contact", (route) =>
    route.fulfill({ status: 500, contentType: "application/json", body: '{"ok":false}' }),
  );
  await page.goto("/en");
  await page.locator(".atlas-nav").getByRole("button", { name: "Contact" }).click();
  await page.getByLabel("Your name").fill("Test sender");
  await page.getByLabel("Email").fill("test@example.com");
  await page.getByLabel("Message").fill("A message that must survive a failed send.");
  await page.getByRole("button", { name: /Send message/ }).click();
  await expect(page.locator(".form-error")).toBeVisible();
  await expect(page.getByLabel("Message")).toHaveValue(
    "A message that must survive a failed send.",
  );
});

test("case study keeps its facts, sections, neighbours and project contact", async ({ page }) => {
  await page.goto("/vi/work/nian-home");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nian Home");
  await expect(page.getByText("Bối cảnh")).toBeVisible();
  await expect(page.getByRole("link", { name: /Vọng/ })).toBeVisible();
  await page.getByRole("button", { name: "Bắt đầu trò chuyện" }).click();
  const dialog = page.getByRole("dialog", { name: "Trò chuyện với Nian" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel("Lời nhắn")).toHaveValue(/Nian Home/);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("the project content remains usable without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      if (String(type).startsWith("webgl")) return null;
      return original.call(this, type, ...args);
    } as typeof original;
  });
  await page.goto("/vi");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator(".ledger-row")).toHaveCount(5);
  await expect(page.locator(".scene-note.is-error")).toBeVisible({ timeout: 30_000 });
});

test("real backend accepts the contact message and persists it", async ({ page }) => {
  test.skip(!process.env.E2E_DATABASE_URL, "E2E_DATABASE_URL is not set");
  const email = `e2e+${Date.now()}-${test.info().project.name}@example.com`;
  const message = `E2E contact message ${Date.now()} for ${test.info().project.name}.`;
  await page.goto("/en");
  await page.waitForTimeout(3200);
  await page.locator(".atlas-nav").getByRole("button", { name: "Contact" }).click();
  await page.getByLabel("Your name").fill("E2E sender");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Message").fill(message);
  await page.getByRole("button", { name: /Send message/ }).click();
  await expect(page.getByText(/Message received/)).toBeVisible();

  const { default: postgres } = await import("postgres");
  const sql = postgres(process.env.E2E_DATABASE_URL!, { max: 1 });
  const rows = await sql<
    Array<{ status: string; locale: string; message: string }>
  >`select status, locale, message from contact_messages where email = ${email} order by created_at desc limit 1`;
  expect(rows).toHaveLength(1);
  expect(rows[0]?.status).toBe("new");
  expect(rows[0]?.locale).toBe("en");
  expect(rows[0]?.message).toBe(message);
  await sql`delete from contact_messages where email = ${email}`;
  await sql`delete from contact_rate_limits where expires_at > now()`;
  await sql.end();
});

test("admin redirects anonymous visitors to login", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.getByRole("heading", { name: "Portfolio CMS" })).toBeVisible();
});

test.describe("narrow viewport", () => {
  test.use({ viewport: { width: 320, height: 720 } });

  test("home and case study do not overflow horizontally", async ({ page }) => {
    for (const url of ["/vi", "/vi/work/nian-home"]) {
      await page.goto(url);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
    }
    await page.goto("/vi");
    const primary = page.locator(".hero-actions .btn-primary");
    await expect(primary).toBeVisible();
    const box = await primary.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  });
});

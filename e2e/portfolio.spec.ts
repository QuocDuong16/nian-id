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
  await expect(page.locator(".console")).toHaveAttribute("aria-label", "Điều khiển cảnh và nhạc");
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
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("keyboard order starts at the skip link and skips navigation", async ({ page }) => {
  await page.goto("/vi");
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip-link")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator(".hero-actions .btn-primary")).toBeFocused();
});

test("localizes the 404 page", async ({ page }) => {
  const response = await page.goto("/en/definitely-not-a-route");
  expect(response?.status()).toBe(404);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This orbit does not exist.");
  await expect(page.getByRole("link", { name: "Back to the Solar System" })).toHaveAttribute(
    "href",
    "/en",
  );
});

test("reports a blocked audio context without a page error", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.addInitScript(() => {
    const Blocked = class {
      constructor() {
        throw new Error("AUDIO_BLOCKED");
      }
    };
    Object.defineProperty(window, "AudioContext", { value: Blocked, configurable: true });
    Object.defineProperty(window, "webkitAudioContext", { value: Blocked, configurable: true });
  });
  await page.goto("/vi");
  await page.locator(".transport-btn.is-primary").click();
  await expect(page.locator(".toast.is-visible")).toContainText("chặn âm thanh");
  await expect(page.locator(".transport-btn.is-primary")).toHaveAttribute("aria-pressed", "false");
  expect(errors).toEqual([]);
});

test("a synchronous double submit sends one request", async ({ page }) => {
  let requests = 0;
  await page.route("**/api/contact", async (route) => {
    requests += 1;
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: '{"ok":true}',
    });
  });
  await page.goto("/en");
  await page.locator(".atlas-nav").getByRole("button", { name: "Contact" }).click();
  await page.getByLabel("Your name").fill("Double Submit");
  await page.getByLabel("Email").fill("double@example.com");
  await page.getByLabel("Message").fill("Only one request should be sent.");
  await page.evaluate(() => {
    const form = document.querySelector<HTMLFormElement>(".contact-form");
    form?.requestSubmit();
    form?.requestSubmit();
  });
  await expect(page.getByText(/Message received/)).toBeVisible();
  expect(requests).toBe(1);
});

test.describe("mobile dossier and contact", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("keeps one modal and restores focus after contact", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.goto("/vi");
    await waitForScene(page);
    await page.locator(".ledger-row").first().click();
    const dossier = page.locator(".project-dossier");
    await expect(dossier).toBeVisible();
    const ask = dossier.getByRole("button", { name: "Trao đổi về dự án" });
    await ask.click();
    const contact = page.getByRole("dialog", { name: "Trò chuyện với Nian" });
    await expect(contact).toBeVisible();
    await expect(dossier).not.toHaveAttribute("role", "dialog");
    await page.keyboard.press("Tab");
    const focusInside = await page.evaluate(() => {
      const panel = document.querySelector(".contact-sheet");
      return !!panel && panel.contains(document.activeElement);
    });
    expect(focusInside).toBe(true);
    await page.keyboard.press("Escape");
    await expect(contact).toHaveCount(0);
    await expect(dossier).toBeVisible();
    await expect(ask).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");
    await page.keyboard.press("Escape");
    await expect(dossier).toHaveCount(0);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
    expect(errors).toEqual([]);
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("freezes the ambient scene", async ({ page }) => {
    await page.goto("/vi");
    await waitForScene(page);
    await expect(page.locator(".render-canvas")).toHaveAttribute("data-reduced-motion", "true");
    await page.waitForTimeout(2_500);
    const first = await page.locator(".plate-scene").screenshot();
    await page.waitForTimeout(1_200);
    const second = await page.locator(".plate-scene").screenshot();
    expect(first.equals(second)).toBe(true);
  });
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

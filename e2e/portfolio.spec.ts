import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";

type AxeViolation = { id: string; impact: string | null; targets: string[] };

async function waitForScene(page: Page) {
  await expect(page.locator(".atlas")).toHaveAttribute("data-scene-state", "ready", {
    timeout: 30_000,
  });
}

async function runAxe(page: Page): Promise<AxeViolation[]> {
  await page.addScriptTag({ path: join(process.cwd(), "node_modules/axe-core/axe.min.js") });
  return page.evaluate(async () => {
    const axe = (
      window as unknown as {
        axe?: {
          run: (
            context: Document,
            options: unknown,
          ) => Promise<{
            violations: Array<{
              id: string;
              impact: string | null;
              nodes: Array<{ target: string[] }>;
            }>;
          }>;
        };
      }
    ).axe;
    if (!axe) throw new Error("axe-core was not injected");
    const result = await axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] },
    });
    return result.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      targets: violation.nodes.flatMap((node) => node.target),
    }));
  });
}

async function controlContrast(page: Page, selector: string) {
  return page
    .locator(selector)
    .first()
    .evaluate((element) => {
      const style = getComputedStyle(element);
      const luminance = (color: string) => {
        const channels = (color.match(/\d+(?:\.\d+)?/g) ?? []).slice(0, 3).map(Number);
        const linear = channels.map((channel) => {
          const normalized = channel / 255;
          return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
        });
        return (linear[0] ?? 0) * 0.2126 + (linear[1] ?? 0) * 0.7152 + (linear[2] ?? 0) * 0.0722;
      };
      const border = luminance(style.borderTopColor);
      const background = luminance(style.backgroundColor);
      return (Math.max(border, background) + 0.05) / (Math.min(border, background) + 0.05);
    });
}

test("renders the database-backed atlas and project ledger", async ({ page }) => {
  await page.goto("/vi");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await waitForScene(page);
  await expect(page.locator(".sky-item")).toHaveCount(5);
  await expect(page.locator(".sky-item").first()).toContainText("Nian Home");
  await expect(page.getByRole("link", { name: "EN" })).toBeVisible();
  await expect(page.locator(".console")).toHaveAttribute("aria-label", "Điều khiển cảnh và nhạc");
});

test("selects the first and second project rows, then closes with Escape", async ({ page }) => {
  await page.goto("/vi");
  await waitForScene(page);
  const rows = page.locator(".sky-item");
  const dossier = page.locator(".project-dossier");
  for (const index of [0, 1]) {
    const row = rows.nth(index);
    const title = (await row.locator(".sky-item-name").textContent())?.trim();
    await row.click();
    await expect(dossier).toBeVisible();
    await expect(dossier.locator("h2")).toHaveText(title ?? "");
    if (index === 0) {
      await expect(dossier.getByRole("link", { name: /Xem case study/ })).toHaveAttribute(
        "href",
        "/vi/work/nian-home",
      );
    }
    await page.keyboard.press("Escape");
    await expect(dossier).toHaveCount(0);
  }
});

test("the desktop keyboard model guards an open folio and restores focus to its legend row", async ({
  page,
}) => {
  test.skip(
    (page.viewportSize()?.width ?? 1280) < 900,
    "desktop folio behaviour; on mobile the dialog owns the keys",
  );
  await page.goto("/vi");
  await waitForScene(page);
  const dossier = page.locator(".project-dossier");
  const row = page.locator(".sky-item").nth(1);
  await row.click();
  await expect(dossier).toBeVisible();

  // View, layer and rotation keys must not unmount the folio behind the
  // reader's back; H stays the deliberate exit.
  await page.keyboard.press("g");
  await expect(dossier).toBeVisible();
  await expect(page.locator(".atlas")).toHaveAttribute("data-view-mode", "solar");
  await page.keyboard.press("o");
  await expect(dossier).toBeVisible();
  await page.keyboard.press("h");
  await expect(dossier).toHaveCount(0);

  // Escape (and H) return focus to the row whose project was closed.
  await expect(row).toBeFocused();
  await expect(page).toHaveURL(/\/vi$/);
});

test("Escape inside the timeline scrubber closes it and refocuses the time control", async ({
  page,
}) => {
  await page.goto("/vi");
  await waitForScene(page);
  await page.keyboard.press("t");
  const panel = page.locator(".timeline-panel");
  await expect(panel).toBeVisible();
  await page.locator(".timeline-scrub").focus();
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(page.locator('button[aria-controls="timeline-panel"]')).toBeFocused();
});

test("the solar toast agrees with the sky status line", async ({ page }) => {
  await page.goto("/vi");
  await waitForScene(page);
  await page.keyboard.press("g");
  await page.keyboard.press("s");
  const toast = (await page.locator(".toast").textContent())?.trim() ?? "";
  const status = (await page.locator(".sky-status").textContent())?.trim() ?? "";
  expect(toastAgreesWithStatus(toast, status)).toBe(true);
});

function toastAgreesWithStatus(toast: string, status: string) {
  if (toast.includes("gần đúng") || toast.includes("Approximate")) {
    return status.includes("gần đúng") || status.includes("Approximate");
  }
  if (toast.includes("trực tiếp") || toast.includes("Live")) {
    return status.includes("trực tiếp") || status.includes("Live");
  }
  return false;
}

test("dragging the sky never selects overlay text", async ({ page }) => {
  await page.goto("/vi");
  await waitForScene(page);
  const canvas = page.locator(".render-canvas");
  const box = await canvas.boundingBox();
  expect(box).toBeTruthy();
  const centerX = box!.x + box!.width / 2;
  const centerY = box!.y + box!.height / 2;
  await page.mouse.move(centerX, centerY);
  await page.mouse.down();
  await page.mouse.move(centerX + 220, centerY + 90, { steps: 10 });
  await page.mouse.up();
  expect(await page.evaluate(() => String(window.getSelection()))).toBe("");
  // The hero is a pointer pass-through: a drag starting on the headline is
  // still a sky drag, not a text selection.
  const headline = page.locator(".hero h1");
  const heroBox = await headline.boundingBox();
  expect(heroBox).toBeTruthy();
  await page.mouse.move(heroBox!.x + heroBox!.width / 2, heroBox!.y + heroBox!.height / 2);
  await page.mouse.down();
  await page.mouse.move(heroBox!.x + heroBox!.width / 2 + 160, heroBox!.y + heroBox!.height / 2, {
    steps: 8,
  });
  await page.mouse.up();
  expect(await page.evaluate(() => String(window.getSelection()))).toBe("");
});

test("the composed reset view keeps every mapped body inside the frame", async ({ page }) => {
  test.skip(
    (page.viewportSize()?.width ?? 1280) < 900,
    "desktop composition contract; the mobile strip is an intentional crop",
  );
  await page.goto("/vi");
  await waitForScene(page);
  // The first paint reports the composed framing through the settle callback.
  const raw = await page.locator(".atlas-stage").getAttribute("data-sky-bounds");
  expect(raw).toBeTruthy();
  const bounds = JSON.parse(raw!) as Record<string, { cx: number; cy: number; r: number }>;
  const viewport = page.viewportSize()!;
  expect(Object.keys(bounds)).toHaveLength(5);
  for (const [slug, probe] of Object.entries(bounds)) {
    expect(probe.cx - probe.r, `${slug} left edge`).toBeGreaterThanOrEqual(-1);
    expect(probe.cx + probe.r, `${slug} right edge`).toBeLessThanOrEqual(viewport.width + 1);
    expect(probe.cy - probe.r, `${slug} top edge`).toBeGreaterThanOrEqual(-1);
    expect(probe.cy + probe.r, `${slug} bottom edge`).toBeLessThanOrEqual(viewport.height + 1);
  }
});

test("only one console panel is open at a time", async ({ page }) => {
  await page.goto("/vi");
  await waitForScene(page);
  await page.keyboard.press("t");
  await expect(page.locator(".timeline-panel")).toBeVisible();
  await page.locator(".scene-controls .control[aria-controls='settings-popover']").click();
  await expect(page.locator(".timeline-panel")).toHaveCount(0);
  await expect(page.locator("#settings-popover")).toBeVisible();
  await page.keyboard.press("t");
  await expect(page.locator("#settings-popover")).toHaveCount(0);
  await expect(page.locator(".timeline-panel")).toBeVisible();
});

test("browser Back closes the folio and restores focus to its row", async ({ page }) => {
  test.skip(
    (page.viewportSize()?.width ?? 1280) < 900,
    "desktop folio; the mobile dialog has its own trap",
  );
  await page.goto("/vi");
  await waitForScene(page);
  const row = page.locator(".sky-item").nth(1);
  const slug = await row.getAttribute("data-slug");
  await row.click();
  await expect(page.locator(".project-dossier")).toBeVisible();
  await page.goBack();
  await expect(page.locator(".project-dossier")).toHaveCount(0);
  await expect(page.locator(`.sky-item[data-slug="${slug}"]`)).toBeFocused();
});

test("Escape leaves exploration and returns focus to the hero CTA", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1280) < 900, "desktop keyboard path");
  await page.goto("/vi");
  await waitForScene(page);
  await page.locator(".hero-actions .btn-primary").click();
  await expect(page.locator(".atlas")).toHaveClass(/is-exploring/);
  await expect(page.locator(".explore-pill")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".atlas")).not.toHaveClass(/is-exploring/);
  await expect(page.locator(".hero-actions .btn-primary")).toBeFocused();
});

test("the explore CTA plays a camera pull-back beat", async ({ page }) => {
  test.skip(
    (page.viewportSize()?.width ?? 1280) < 900,
    "desktop beat; mobile enters explore by scrolling to the index",
  );
  await page.goto("/vi");
  await waitForScene(page);
  await page.locator(".hero-actions .btn-primary").click();
  await expect(page.locator(".atlas")).toHaveClass(/is-exploring/);
  await expect(page.locator(".atlas-stage")).toHaveAttribute("data-flight-ms", /5[0-9]\d/);
  await page.locator(".explore-exit").click();
  await expect(page.locator(".atlas")).not.toHaveClass(/is-exploring/);
  // Exiting must not drop focus onto body: the hero is hidden while
  // exploring, so the restore waits for the state to commit.
  await expect(page.locator(".hero-actions .btn-primary")).toBeFocused();
});

test("keeps document language and skip link in sync across locale changes", async ({ page }) => {
  await page.goto("/vi");
  await page.getByRole("link", { name: "EN", exact: true }).click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Ideas");
  await expect(page.getByRole("heading", { name: /Selected work/ })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator(".skip-link")).toHaveText("Skip to content");

  await page.getByRole("link", { name: "VI", exact: true }).click();
  await expect(page).toHaveURL(/\/vi$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(page.locator(".skip-link")).toHaveText("Bỏ qua đến nội dung");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(page.locator(".skip-link")).toHaveText("Bỏ qua đến nội dung");

  await page.goto("/vi/work/nian-home");
  await page.getByRole("link", { name: "EN" }).click();
  await expect(page).toHaveURL(/\/en\/work\/nian-home$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator(".skip-link")).toHaveText("Skip to content");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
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
  // The disabled submit blurred itself; focus must land on the retry action,
  // not on body.
  await expect(page.getByRole("button", { name: /Try again/ })).toBeFocused();
  await expect(page.getByLabel("Message")).toHaveValue(
    "A message that must survive a failed send.",
  );
});

test("keeps the typed message when rate limited", async ({ page }) => {
  await page.route("**/api/contact", (route) =>
    route.fulfill({
      status: 429,
      headers: { "Retry-After": "900" },
      contentType: "application/json",
      body: '{"ok":false,"error":"rate_limited"}',
    }),
  );
  await page.goto("/en");
  await page.locator(".atlas-nav").getByRole("button", { name: "Contact" }).click();
  await page.getByLabel("Your name").fill("Rate Limited");
  await page.getByLabel("Email").fill("limited@example.com");
  await page.getByLabel("Message").fill("A rate-limited message must stay editable.");
  await page.getByRole("button", { name: /Send message/ }).click();
  await expect(page.locator(".form-error")).toBeVisible();
  // The primary action becomes an explicit retry once sending fails.
  await expect(page.getByRole("button", { name: /Try again/ })).toBeEnabled();
  await expect(page.getByLabel("Message")).toHaveValue(
    "A rate-limited message must stay editable.",
  );
});

test("case study keeps its facts, sections, neighbours and project contact", async ({ page }) => {
  await page.goto("/vi/work/nian-home");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nian Home");
  // "Bối cảnh" appears twice now: as the on-page index link and the section h2.
  await expect(page.getByRole("heading", { name: "Bối cảnh" })).toBeVisible();
  await expect(page.locator(".case-index a")).toHaveCount(3);
  const next = page.locator(".case-next a.is-next");
  await expect(next).toBeVisible();
  const nextTitle = (await next.locator("strong").textContent())?.trim();
  await page.getByRole("button", { name: "Bắt đầu trò chuyện" }).click();
  const dialog = page.getByRole("dialog", { name: "Trò chuyện với Nian" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel("Lời nhắn")).toHaveValue(/Nian Home/);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await next.click();
  await expect(page).toHaveURL(/\/vi\/work\/.+/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(nextTitle ?? "");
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
  await expect(page.locator(".sky-item")).toHaveCount(5);
  await expect(page.locator(".scene-note.is-error")).toBeVisible({ timeout: 30_000 });
});

test("real backend accepts the contact message, deduplicates a replay and rejects key reuse", async ({
  page,
}) => {
  test.skip(!process.env.E2E_DATABASE_URL, "E2E_DATABASE_URL is not set");
  const email = `e2e+${Date.now()}-${test.info().project.name}@example.com`;
  const message = `E2E contact message ${Date.now()} for ${test.info().project.name}.`;
  const forwardedFor = `203.0.113.${Date.now() % 250}`;
  let submitted: Record<string, unknown> | undefined;
  page.on("request", (request) => {
    if (!submitted && request.url().endsWith("/api/contact") && request.method() === "POST") {
      submitted = request.postDataJSON() as Record<string, unknown>;
    }
  });
  await page.setExtraHTTPHeaders({ "x-forwarded-for": forwardedFor });
  await page.goto("/en");
  await page.waitForTimeout(3200);
  await page.locator(".atlas-nav").getByRole("button", { name: "Contact" }).click();
  await page.getByLabel("Your name").fill("E2E sender");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Message").fill(message);
  await page.getByRole("button", { name: /Send message/ }).click();
  await expect(page.getByText(/Message received/)).toBeVisible();
  expect(submitted?.idempotencyKey).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );

  const replay = await page.request.post("/api/contact", {
    data: submitted,
    headers: { "x-forwarded-for": forwardedFor },
  });
  expect(replay.status()).toBe(201);
  expect(await replay.json()).toMatchObject({ ok: true, deduplicated: true });

  const conflict = await page.request.post("/api/contact", {
    data: { ...submitted, message: `${message} (edited)` },
    headers: { "x-forwarded-for": forwardedFor },
  });
  expect(conflict.status()).toBe(409);
  expect(await conflict.json()).toMatchObject({ ok: false, error: "idempotency_conflict" });

  const { default: postgres } = await import("postgres");
  const sql = postgres(process.env.E2E_DATABASE_URL!, { max: 1 });
  const rows = await sql<
    Array<{ status: string; locale: string; message: string; client_hash: string }>
  >`select status, locale, message, client_hash from contact_messages where email = ${email} order by created_at desc`;
  expect(rows).toHaveLength(1);
  expect(rows[0]?.status).toBe("new");
  expect(rows[0]?.locale).toBe("en");
  expect(rows[0]?.message).toBe(message);
  await sql`delete from contact_messages where email = ${email}`;
  await sql`delete from contact_rate_limits where client_hash = ${rows[0]?.client_hash ?? ""}`;
  await sql.end();
});

test("concurrent contact retries persist one message and consume one quota slot", async ({
  page,
}) => {
  test.skip(!process.env.E2E_DATABASE_URL, "E2E_DATABASE_URL is not set");
  const email = `e2e-race+${Date.now()}-${test.info().project.name}@example.com`;
  const forwardedFor = `198.51.100.${Date.now() % 250}`;
  let submitted: Record<string, unknown> | undefined;

  await page.route("**/api/contact", async (route) => {
    submitted = route.request().postDataJSON() as Record<string, unknown>;
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: '{"ok":false}',
    });
  });

  await page.goto("/en");
  await page.locator(".atlas-nav").getByRole("button", { name: "Contact" }).click();
  await page.getByLabel("Your name").fill("Concurrent Sender");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Message").fill("A concurrent replay must use only one quota slot.");
  await page.getByRole("button", { name: /Send message/ }).click();
  await expect(page.locator(".form-error")).toBeVisible();
  expect(submitted?.idempotencyKey).toBeTruthy();
  await page.unroute("**/api/contact");

  const { default: postgres } = await import("postgres");
  const sql = postgres(process.env.E2E_DATABASE_URL!, { max: 1 });
  try {
    const [first, second] = await Promise.all([
      page.request.post("/api/contact", {
        data: submitted,
        headers: { "x-forwarded-for": forwardedFor },
      }),
      page.request.post("/api/contact", {
        data: submitted,
        headers: { "x-forwarded-for": forwardedFor },
      }),
    ]);
    expect([first.status(), second.status()]).toEqual([201, 201]);
    const responses = await Promise.all([first.json(), second.json()]);
    expect(responses.filter((response) => response.deduplicated)).toHaveLength(1);

    const rows = await sql<
      Array<{ client_hash: string }>
    >`select client_hash from contact_messages where email = ${email}`;
    expect(rows).toHaveLength(1);
    const limits = await sql<
      Array<{ window_minutes: number; count: number }>
    >`select window_minutes, count from contact_rate_limits where client_hash = ${rows[0]!.client_hash}`;
    expect(limits).toHaveLength(2);
    expect(limits.map((limit) => limit.count)).toEqual([1, 1]);
  } finally {
    const clients = await sql<
      Array<{ client_hash: string }>
    >`select distinct client_hash from contact_messages where email = ${email}`;
    await sql`delete from contact_messages where email = ${email}`;
    for (const client of clients) {
      await sql`delete from contact_rate_limits where client_hash = ${client.client_hash}`;
    }
    await sql.end();
  }
});

test("control boundaries meet non-text contrast on public and admin", async ({ page }) => {
  await page.goto("/en");
  await page.locator(".atlas-nav").getByRole("button", { name: "Contact" }).click();
  for (const selector of [".contact-form .field input", ".contact-form .field textarea"]) {
    expect(await controlContrast(page, selector), selector).toBeGreaterThanOrEqual(3);
  }
  await page.evaluate(() => {
    const fixture = document.createElement("label");
    fixture.className = "timeline-speed";
    fixture.innerHTML = '<select aria-label="Speed probe"><option>1x</option></select>';
    document.body.appendChild(fixture);
  });
  expect(await controlContrast(page, ".timeline-speed select")).toBeGreaterThanOrEqual(3);
  // The login page hydrates and prefetches its portfolio link; injecting
  // the probe fixture before that settles gets the nodes wiped.
  await page.goto("/admin/login", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    const fixture = document.createElement("div");
    fixture.innerHTML = [
      '<label class="admin-field"><input aria-label="Field probe" /></label>',
      '<div class="admin-search-field"><input aria-label="Search probe" /></div>',
      '<label class="admin-filter-select"><select aria-label="Filter probe"><option>All</option></select></label>',
    ].join("");
    document.querySelector(".admin-root")?.appendChild(fixture);
  });
  for (const selector of [
    ".admin-field input",
    ".admin-search-field",
    ".admin-filter-select select",
  ]) {
    expect(await controlContrast(page, selector), selector).toBeGreaterThanOrEqual(3);
  }
});

test("admin mobile controls use 16px text to prevent iOS input zoom", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // The login page hydrates and prefetches its portfolio link; injecting
  // the probe fixture before that settles gets the nodes wiped.
  await page.goto("/admin/login", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    const fixture = document.createElement("div");
    fixture.innerHTML = [
      '<label class="admin-field"><input aria-label="Field probe" /></label>',
      '<div class="admin-search-field"><input aria-label="Search probe" /></div>',
      '<label class="admin-filter-select"><select aria-label="Filter probe"><option>All</option></select></label>',
      '<form class="admin-message-status-form"><select aria-label="Status probe"><option>New</option></select></form>',
      '<input type="file" aria-label="File probe" />',
    ].join("");
    document.querySelector(".admin-root")?.appendChild(fixture);
  });
  const sizes = await page
    .locator(
      ".admin-field input, .admin-search-field input, .admin-filter-select select, .admin-message-status-form select, .admin-root input[type='file']",
    )
    .evaluateAll((elements) => elements.map((element) => getComputedStyle(element).fontSize));
  expect(sizes).toHaveLength(5);
  for (const size of sizes) expect(size).toBe("16px");
});

test("admin redirects anonymous visitors to an English login", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.getByRole("heading", { name: "Portfolio CMS" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator(".skip-link")).toHaveText("Skip to content");
});

test("admin 404 uses English and returns to the dashboard", async ({ page }) => {
  const response = await page.goto("/admin/definitely-not-a-route");
  expect(response?.status()).toBe(404);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator(".skip-link")).toHaveText("Skip to content");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "This admin page does not exist.",
  );
  await expect(page.getByRole("link", { name: "Back to the dashboard" })).toHaveAttribute(
    "href",
    "/admin",
  );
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

test("localizes the public 404 page", async ({ page }) => {
  const response = await page.goto("/en/definitely-not-a-route");
  expect(response?.status()).toBe(404);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator(".skip-link")).toHaveText("Skip to content");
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
  await page.locator(".scene-controls .control[aria-controls='sound-popover']").click();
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
  await expect(page.locator(".contact-success")).toBeFocused();
  expect(requests).toBe(1);
  await page.keyboard.press("Escape");
  await expect(page.locator(".atlas-nav").getByRole("button", { name: "Contact" })).toBeFocused();
});

test.describe("mobile dossier and contact", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("keeps one modal and restores the original opener after nested sheets", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.goto("/vi");
    await waitForScene(page);
    const row = page.locator(".sky-item").first();
    const dossier = page.locator(".project-dossier");
    await row.click();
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
    await expect(row).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe("");

    await row.click();
    await expect(dossier).toBeVisible();
    await ask.click();
    await expect(contact).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(ask).toBeFocused();
    await page.locator(".dossier-close").click();
    await expect(dossier).toHaveCount(0);
    await expect(row).toBeFocused();
    expect(errors).toEqual([]);
  });

  test("ignores scene shortcuts while the dossier modal is open", async ({ page }) => {
    await page.goto("/vi");
    await waitForScene(page);
    await page.locator(".sky-item").first().click();
    const dossier = page.locator(".project-dossier");
    await expect(dossier).toBeVisible();
    await page.keyboard.press("g");
    await page.keyboard.press("t");
    await page.keyboard.press("h");
    await expect(dossier).toBeVisible();
    await expect(page.locator(".timeline-panel")).toHaveCount(0);
    await expect(page.locator(".atlas")).toHaveAttribute("data-view-mode", "solar");
    await page.keyboard.press("Escape");
    await expect(dossier).toHaveCount(0);
  });

  test("uses 16px form controls to avoid iOS focus zoom", async ({ page }) => {
    await page.goto("/vi");
    await page.locator(".atlas-nav").getByRole("button", { name: "Liên hệ" }).click();
    await expect(page.getByRole("dialog", { name: "Trò chuyện với Nian" })).toBeVisible();
    const sizes = await page
      .locator(".contact-form .field input, .contact-form .field textarea")
      .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).fontSize));
    expect(sizes.length).toBe(3);
    for (const size of sizes) expect(size).toBe("16px");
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

test("keeps interactive controls at or above 44px at 390 and 1440", async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/vi");
    await page.locator(".sky-item").first().click();
    await expect(page.locator(".project-dossier")).toBeVisible();
    const folioSelectors = [".dossier-close", ".dossier-nav .icon-btn"];
    for (const selector of folioSelectors) {
      const sizes = await page.locator(selector).evaluateAll((nodes) =>
        nodes.map((node) => {
          const rect = node.getBoundingClientRect();
          return { width: rect.width, height: rect.height };
        }),
      );
      expect(sizes.length, `${selector} at ${width}px`).toBeGreaterThan(0);
      for (const size of sizes) {
        expect(size.width, `${selector} width at ${width}px`).toBeGreaterThanOrEqual(44);
        expect(size.height, `${selector} height at ${width}px`).toBeGreaterThanOrEqual(44);
      }
    }
    await page.keyboard.press("Escape");
    await page.locator(".scene-controls .control[aria-controls='sound-popover']").click();
    const selectors = [
      ".hero-actions .btn-primary",
      ".sky-item",
      ".scene-controls .control",
      ".sound-popover .transport-btn",
    ];
    for (const selector of selectors) {
      const sizes = await page.locator(selector).evaluateAll((nodes) =>
        nodes.map((node) => {
          const rect = node.getBoundingClientRect();
          return { width: rect.width, height: rect.height };
        }),
      );
      expect(sizes.length, `${selector} at ${width}px`).toBeGreaterThan(0);
      for (const size of sizes) {
        expect(size.width, `${selector} width at ${width}px`).toBeGreaterThanOrEqual(44);
        expect(size.height, `${selector} height at ${width}px`).toBeGreaterThanOrEqual(44);
      }
    }
    // Social links live in the about sheet.
    await page.keyboard.press("Escape");
    await page.locator(".atlas-nav").getByRole("button", { name: "Giới thiệu" }).click();
    await expect(page.locator(".about-sheet")).toBeVisible();
    const socialSize = await page.locator(".about-social .social-link").first().boundingBox();
    expect(socialSize?.width ?? 0, `social width at ${width}px`).toBeGreaterThanOrEqual(44);
    expect(socialSize?.height ?? 0, `social height at ${width}px`).toBeGreaterThanOrEqual(44);
    await page.keyboard.press("Escape");

    await page.goto("/vi/work/nian-home");
    const localeSize = await page.locator(".case-nav .locale-link").boundingBox();
    expect(localeSize?.width ?? 0, `locale width at ${width}px`).toBeGreaterThanOrEqual(44);
    expect(localeSize?.height ?? 0, `locale height at ${width}px`).toBeGreaterThanOrEqual(44);
  }
});

test("has no horizontal overflow from 320 to 1440", async ({ page }) => {
  for (const width of [320, 360, 390, 430, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const url of ["/vi", "/vi/work/nian-home"]) {
      await page.goto(url);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${url} at ${width}px`).toBeLessThanOrEqual(1);
    }
  }
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/vi");
  const primary = page.locator(".hero-actions .btn-primary");
  await expect(primary).toBeVisible();
  const box = await primary.boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
});

test("core public states have no automated WCAG A/AA violations", async ({ page }) => {
  await page.goto("/vi");
  await waitForScene(page);
  expect(await runAxe(page), "home").toEqual([]);

  await page.locator(".sky-item").first().click();
  await expect(page.locator(".project-dossier")).toBeVisible();
  expect(await runAxe(page), "dossier").toEqual([]);
  await page.keyboard.press("Escape");

  await page.locator(".atlas-nav").getByRole("button", { name: "Liên hệ" }).click();
  await expect(page.getByRole("dialog", { name: "Trò chuyện với Nian" })).toBeVisible();
  expect(await runAxe(page), "contact").toEqual([]);
  await page.keyboard.press("Escape");

  await page.locator(".atlas-nav").getByRole("button", { name: "Giới thiệu" }).click();
  await expect(page.locator(".about-sheet")).toBeVisible();
  const stats = await page.locator(".about-stats > div").evaluateAll((nodes) =>
    nodes.map((node) => ({
      tags: Array.from(node.children).map((child) => child.tagName),
      termTop: node.querySelector("dt")?.getBoundingClientRect().top,
      valueTop: node.querySelector("dd")?.getBoundingClientRect().top,
    })),
  );
  expect(stats.length).toBeGreaterThan(0);
  for (const stat of stats) {
    expect(stat.tags).toEqual(["DT", "DD"]);
    expect(stat.valueTop).toBeLessThan(stat.termTop ?? 0);
  }
  expect(await runAxe(page), "about").toEqual([]);
});

test("case study, 404 and admin login have no automated WCAG A/AA violations", async ({ page }) => {
  await page.goto("/vi/work/nian-home");
  expect(await runAxe(page), "case study").toEqual([]);

  const notFound = await page.goto("/vi/definitely-not-a-route");
  expect(notFound?.status()).toBe(404);
  expect(await runAxe(page), "404").toEqual([]);

  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Portfolio CMS" })).toBeVisible();
  expect(await runAxe(page), "admin login").toEqual([]);
});

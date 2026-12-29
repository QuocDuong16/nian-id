import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { expect, test, type Page } from "@playwright/test";

type AxeViolation = { id: string; impact: string | null; targets: string[] };

function escapeSql(value: string) {
  return value.replaceAll("'", "''");
}

/** Locates the local D1 SQLite file managed by cf/Vite under `.cloudflare/state`. */
function localD1Path() {
  const dir = resolve(process.cwd(), ".cloudflare/state/v3/d1/miniflare-D1DatabaseObject");
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".sqlite"))) {
    const db = new DatabaseSync(join(dir, file));
    try {
      const row = db
        .prepare(
          "select name from sqlite_master where type = 'table' and name = 'contact_messages'",
        )
        .get();
      if (row) return join(dir, file);
    } finally {
      db.close();
    }
  }
  throw new Error(
    "No migrated local D1 database found. Run `bun run db:migrate:local` and `bun run db:seed` first.",
  );
}

function d1Rows<T>(query: string): T[] {
  const db = new DatabaseSync(localD1Path());
  try {
    db.exec("PRAGMA busy_timeout = 5000");
    return db.prepare(query).all() as T[];
  } finally {
    db.close();
  }
}

function d1Exec(query: string) {
  const db = new DatabaseSync(localD1Path());
  try {
    db.exec("PRAGMA busy_timeout = 5000");
    db.exec(query);
  } finally {
    db.close();
  }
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

test("renders the editorial paper index ledger, filters rows, and swaps preview plate", async ({
  page,
}) => {
  await page.goto("/vi");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Bảng chỉ mục dự án/ })).toBeVisible();
  await expect(page.locator(".ledger-count")).toHaveText("06 HỒ SƠ");
  await expect(page.locator(".ledger-row")).toHaveCount(6);
  await expect(page.locator(".ledger-row").first()).toContainText("Thơ Fleur");
  await expect(page.locator(".locale-switch").getByRole("link", { name: "EN" })).toBeVisible();

  // Desktop pure-CSS :has() plate preview swap on row hover
  if ((page.viewportSize()?.width ?? 1280) > 960) {
    const firstPlate = page.locator('.preview-card[data-slug="thofleur"]');
    const secondPlate = page.locator('.preview-card[data-slug="nian-home"]');
    await expect(firstPlate).toHaveCSS("opacity", "1");
    await page.locator('.ledger-row[data-slug="nian-home"]').hover();
    await expect(secondPlate).toHaveCSS("opacity", "1");
    await expect(firstPlate).toHaveCSS("opacity", "0");
  }

  // Filter chips show counts for the six published dossiers.
  await page.getByRole("button", { name: /^Sản phẩm/ }).click();
  await expect(page.locator(".ledger-row")).toHaveCount(4);
  await expect(page.locator(".ledger-count")).toHaveText("04 HỒ SƠ");

  await page.getByRole("button", { name: /^Thiết kế/ }).click();
  await expect(page.locator(".ledger-row")).toHaveCount(1);
  await expect(page.locator(".ledger-count")).toHaveText("01 HỒ SƠ");
  await expect(page.locator(".ledger-row").first()).toContainText("Niandio");

  await page.getByRole("button", { name: /^Tất cả/ }).click();
  await expect(page.locator(".ledger-row")).toHaveCount(6);
  await expect(page.locator(".ledger-count")).toHaveText("06 HỒ SƠ");
});

test("navigates from index ledger to case study essay with TOC, project contact, and pager", async ({
  page,
}) => {
  await page.goto("/vi");
  await page.locator(".ledger-row").first().click();
  await expect(page).toHaveURL(/\/vi\/work\/thofleur$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thơ Fleur");
  await expect(page.locator(".essay-progress-readout")).toBeVisible();
  await expect(page.locator(".facts-list .fact-row")).toHaveCount(4);
  await expect(page.getByRole("heading", { name: "Bối cảnh" })).toBeVisible();
  await expect(page.locator(".case-index a")).toHaveCount(4);
  await expect(page.locator(".essay-highlight-box")).toBeVisible();
  await expect(page.locator(".essay-links a", { hasText: "Xem website" })).toHaveAttribute(
    "href",
    "https://thofleur.com",
  );

  const next = page.locator(".essay-pager a.is-next");
  await expect(next).toBeVisible();
  const nextTitle = (await next.locator(".pager-title").textContent())?.trim();

  await page.getByRole("button", { name: /Trao đổi về dự án này/ }).click();
  const dialog = page.getByRole("dialog", { name: "Trò chuyện với Nian" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel("Lời nhắn")).toHaveValue(/Thơ Fleur/);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);

  await next.click();
  await expect(page).toHaveURL(/\/vi\/work\/.+/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(nextTitle ?? "");
});

test("opens About from a case study page and links the new projects correctly", async ({
  page,
}) => {
  await page.goto("/vi/work/thofleur");
  await page.locator(".nav-links").getByRole("button", { name: "Hồ sơ" }).click();
  await expect(page.locator(".about-sheet")).toBeVisible();
  await expect(page.locator(".about-sheet")).toContainText("Nguyễn Võ Quốc Dương");
  await page.keyboard.press("Escape");
  await expect(page.locator(".about-sheet")).toHaveCount(0);

  await page.goto("/vi/work/anve");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("AnVề");
  await expect(page.locator(".essay-links a", { hasText: "Xem website" })).toHaveAttribute(
    "href",
    "https://anve.niand.id.vn",
  );
  await expect(page.locator(".essay-links a", { hasText: "Mã nguồn" })).toHaveAttribute(
    "href",
    "https://github.com/QuocDuong16/anve",
  );

  await page.goto("/vi/work/kestrel");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kestrel");
  await expect(page.locator(".essay-links a", { hasText: "Mã nguồn" })).toHaveAttribute(
    "href",
    "https://github.com/QuocDuong16/kestrel",
  );
  await expect(page.locator(".essay-contact-panel h2")).toContainText("công cụ desktop Windows");

  await page.goto("/vi/work/niandio");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Niandio");
  await expect(page.locator(".essay-links a", { hasText: "Xem website" })).toHaveAttribute(
    "href",
    "https://niand.io.vn",
  );
  await expect(page.locator(".essay-source-note")).toContainText("Mã nguồn riêng tư");
  await expect(page.locator(".essay-contact-panel h2")).toContainText(
    "landing page dịch vụ rõ phạm vi",
  );
});

test("keeps document language and skip link in sync across locale changes", async ({ page }) => {
  await page.goto("/vi");
  await page.locator(".locale-switch").getByRole("link", { name: "EN", exact: true }).click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Ideas");
  await expect(page.getByRole("heading", { name: /Project Index Ledger/ })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator(".skip-link")).toHaveText("Skip to content");

  await page.locator(".locale-switch").getByRole("link", { name: "VI", exact: true }).click();
  await expect(page).toHaveURL(/\/vi$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(page.locator(".skip-link")).toHaveText("Bỏ qua đến nội dung");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(page.locator(".skip-link")).toHaveText("Bỏ qua đến nội dung");

  await page.goto("/vi/work/nian-home");
  await page.locator(".locale-switch").getByRole("link", { name: "EN", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/work\/nian-home$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator(".skip-link")).toHaveText("Skip to content");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("opens ambient audio popover, handles empty track list cleanly, and closes on Escape", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto("/vi");
  const toggle = page.locator('.rail-controls .pill-control[aria-controls="audio-popover"]');
  await toggle.click();
  const popover = page.locator("#audio-popover");
  await expect(popover).toBeVisible();
  await expect(popover.locator(".audio-empty")).toBeVisible();
  await expect(popover.locator(".audio-empty")).toHaveText("Chưa có bản nhạc nào.");
  await expect(popover.locator(".track-item")).toHaveCount(0);

  await popover.locator(".btn-ink-sm").click();
  await expect(page.locator(".editorial-toast")).toContainText("Chưa có bản nhạc nào.");
  await expect(popover.locator(".btn-ink-sm")).toHaveAttribute("aria-pressed", "false");

  await page.keyboard.press("Escape");
  await expect(popover).toHaveCount(0);
  await expect(toggle).toBeFocused();
  expect(errors).toEqual([]);
});

test("opens the about sheet, verifies stats order, transitions to contact, and restores focus", async ({
  page,
}) => {
  await page.goto("/vi");
  const aboutBtn = page.locator(".nav-links").getByRole("button", { name: "Hồ sơ" });
  await aboutBtn.click();
  const aboutDialog = page.locator(".about-sheet");
  await expect(aboutDialog).toBeVisible();
  await expect(aboutDialog).toBeFocused();
  await expect(aboutDialog.locator(".about-stats")).toContainText("Hồ sơ đã xuất bản");
  await expect(aboutDialog.locator(".about-stats")).toContainText("06");

  const stats = await aboutDialog.locator(".about-stats > div").evaluateAll((nodes) =>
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

  await aboutDialog.getByRole("button", { name: /Bắt đầu trò chuyện/ }).click();
  await expect(aboutDialog).toHaveCount(0);
  const contactDialog = page.getByRole("dialog", { name: "Trò chuyện với Nian" });
  await expect(contactDialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(contactDialog).toHaveCount(0);
  await expect(aboutBtn).toBeFocused();
});

test("opens the contact sheet, traps focus, validates inline, and restores focus on Escape", async ({
  page,
}) => {
  await page.goto("/en");
  const contactButton = page.locator(".nav-links").getByRole("button", { name: "Contact" });
  await contactButton.click();
  const dialog = page.getByRole("dialog", { name: "Talk to Nian" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("not a chatbot");
  await expect(dialog).toBeFocused();

  await dialog.getByRole("button", { name: /Send message/ }).click();
  await expect(dialog.locator(".field-error")).toHaveCount(4);
  await expect(dialog.getByLabel("Your name")).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(contactButton).toBeFocused();
});

test("publishes the privacy policy and requires explicit consent before sending", async ({
  page,
}) => {
  const rootRedirect = await page.request.get("/", { maxRedirects: 0 });
  expect(rootRedirect.status()).toBe(308);
  expect(rootRedirect.headers().location).toBe("/vi");
  const privacyRedirect = await page.request.get("/privacy", { maxRedirects: 0 });
  expect(privacyRedirect.status()).toBe(308);
  expect(privacyRedirect.headers().location).toBe("/vi/privacy");

  await page.goto("/privacy");
  await expect(page).toHaveURL(/\/vi\/privacy$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Chính sách quyền riêng tư");
  await expect(page.locator(".legal-article")).toContainText("Nguyễn Võ Quốc Dương");
  await expect(page.locator(".legal-article")).toContainText("contact@niand.id.vn");
  await expect(page.locator(".legal-article")).toContainText(
    "Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15",
  );
  await expect(page.locator(".legal-article")).toContainText("tích chọn đồng ý");

  await page.goto("/vi");
  await page.locator(".nav-links").getByRole("button", { name: "Liên hệ" }).click();
  await page.getByLabel("Tên của bạn").fill("Consent Gate");
  await page.getByLabel("Email").fill("consent@example.com");
  await page.getByLabel("Lời nhắn").fill("A message that must wait for explicit privacy consent.");
  await page.getByRole("button", { name: /Gửi lời nhắn/ }).click();
  await expect(page.locator(".field-error")).toHaveCount(1);
  await expect(page.getByRole("checkbox")).toBeFocused();
  await expect(page.getByRole("checkbox")).not.toBeChecked();

  const tokenResponse = await page.request.get("/api/contact/token");
  const { token } = (await tokenResponse.json()) as { token: string };
  const rejected = await page.request.post("/api/contact", {
    data: {
      locale: "vi",
      name: "Consent Gate",
      email: "consent@example.com",
      message: "The server must reject this request without explicit consent.",
      formToken: token,
      website: "",
    },
  });
  expect(rejected.status()).toBe(400);
  expect(await rejected.json()).toMatchObject({ ok: false, error: "invalid_input" });
});

test("keeps title, canonical and Open Graph inside <head> for non-JS crawlers", async ({
  request,
}) => {
  // Social crawlers never run JS, and ISR hands the first render to every later
  // visitor, so metadata must stay blocking for an ordinary user agent as well.
  const browserUserAgent =
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";
  const documents = [
    { path: "/vi", schema: ["Person"] },
    { path: "/en", schema: ["Person"] },
    { path: "/vi/privacy", schema: [] },
    { path: "/en/privacy", schema: [] },
    { path: "/vi/work/kestrel", schema: ["CreativeWork", "BreadcrumbList"] },
    { path: "/en/work/niandio", schema: ["CreativeWork", "BreadcrumbList"] },
  ];
  for (const { path, schema } of documents) {
    const response = await request.get(path, { headers: { "user-agent": browserUserAgent } });
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    const head = html.slice(0, html.indexOf("</head>"));
    expect(head, path).toMatch(/<title>[^<]+<\/title>/);
    expect(head, path).toMatch(
      new RegExp(`rel="canonical" href="[^"]*${path.replaceAll("/", "\\/")}"`),
    );
    expect(head, path).toContain('property="og:title"');
    expect(head, path).toContain('property="og:image"');
    expect(head, path).toContain('name="twitter:card"');
    for (const type of schema) {
      expect(html, `${path} ${type}`).toContain(`"@type":"${type}"`);
    }
  }
});

test("serves responsive covers and releases the deferred display font", async ({ page }) => {
  // Every static cover has 720w/1000w/1200w candidates; the preload carries the
  // same srcSet so a phone never downloads the full file beside its candidate.
  for (const slug of ["thofleur", "nian-home", "nian-id", "kestrel", "anve", "niandio"]) {
    for (const variant of ["-720", "-1000", ""]) {
      const response = await page.request.get(`/plates/${slug}${variant}.webp`);
      expect(response.status(), `/plates/${slug}${variant}.webp`).toBe(200);
      expect(response.headers()["content-type"]).toContain("image/webp");
    }
  }

  const document = await page.request.get("/vi/work/thofleur");
  const html = await document.text();
  expect(html).toMatch(
    /<link rel="preload" as="image" imageSrcSet="\/plates\/thofleur-720\.webp 720w[^"]*thofleur\.webp 1200w"/,
  );
  expect(html).toMatch(/<img src="\/plates\/thofleur\.webp" srcSet="[^"]*720w[^"]*1200w" sizes="/);
  expect(html).toMatch(/<img[^>]*thofleur-detail\.webp[^>]*fetchPriority="low"/);
  expect(html).toMatch(/<\/main><script>\(function\(\)\{\s*var initial=document\.readyState/);

  // While the cover is still downloading no Newsreader file may be requested
  // (the fallback stack must not name the self-hosted family); once the cover
  // has painted the display face loads and swaps in for good.
  await page.route(/\/plates\/thofleur(-\d+)?\.webp$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  const newsreaderRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/newsreader-")) newsreaderRequests.push(request.url());
  });
  await page.goto("/vi/work/thofleur", { waitUntil: "domcontentloaded" });
  const headingFont = () =>
    page.locator("h1").evaluate((element) => getComputedStyle(element).fontFamily);
  await expect(page.locator("html")).toHaveClass(/defer-display-font/);
  await expect
    .poll(headingFont)
    .toMatch(/^"Newsreader Fallback", Georgia, "Times New Roman", serif$/);
  await page.waitForTimeout(300);
  expect(newsreaderRequests).toEqual([]);
  await expect(page.locator("html")).not.toHaveClass(/defer-display-font/);
  await expect.poll(headingFont).toMatch(/^Newsreader, "Newsreader Fallback", Newsreader, Georgia/);
  await expect.poll(() => newsreaderRequests.length).toBeGreaterThan(0);
  // Every face is in before the swap, so nothing may load after it.
  const facesAtSwap = newsreaderRequests.length;
  await page.waitForTimeout(1200);
  expect(newsreaderRequests).toHaveLength(facesAtSwap);
});

test("swaps the display serif in once on the homepage, including the hero italic", async ({
  page,
}) => {
  // Faces that take effect one file at a time reflow the headline through mixed
  // fallback/webfont states; the page must wait for all of them (CLS).
  await page.route(/\/_vinext_fonts\/newsreader-/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  const newsreaderRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/newsreader-")) newsreaderRequests.push(request.url());
  });
  await page.goto("/vi", { waitUntil: "domcontentloaded" });
  const accentFont = () =>
    page.locator(".hero-h1 em").evaluate((element) => getComputedStyle(element).fontFamily);
  await expect(page.locator("html")).toHaveClass(/defer-display-font/);
  await expect
    .poll(accentFont)
    .toMatch(/^"Newsreader Fallback", Georgia, "Times New Roman", serif$/);
  await expect(page.locator("html")).not.toHaveClass(/defer-display-font/);
  await expect.poll(accentFont).toMatch(/^Newsreader, "Newsreader Fallback"/);

  // latin + vietnamese for both the normal and the serif italic faces.
  expect(new Set(newsreaderRequests).size).toBeGreaterThanOrEqual(4);
  const facesAtSwap = newsreaderRequests.length;
  await page.waitForTimeout(1200);
  expect(newsreaderRequests).toHaveLength(facesAtSwap);
});

test("keeps the typed message when the send fails", async ({ page }) => {
  await page.route("**/api/contact", (route) =>
    route.fulfill({ status: 500, contentType: "application/json", body: '{"ok":false}' }),
  );
  await page.goto("/en");
  await page.locator(".nav-links").getByRole("button", { name: "Contact" }).click();
  await page.getByLabel("Your name").fill("Test sender");
  await page.getByLabel("Email").fill("test@example.com");
  await page.getByLabel("Message").fill("A message that must survive a failed send.");
  await page.getByRole("checkbox", { name: /Privacy Policy/ }).check();
  await page.getByRole("button", { name: /Send message/ }).click();
  await expect(page.locator(".form-error")).toBeVisible();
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
  await page.locator(".nav-links").getByRole("button", { name: "Contact" }).click();
  await page.getByLabel("Your name").fill("Rate Limited");
  await page.getByLabel("Email").fill("limited@example.com");
  await page.getByLabel("Message").fill("A rate-limited message must stay editable.");
  await page.getByRole("checkbox", { name: /Privacy Policy/ }).check();
  await page.getByRole("button", { name: /Send message/ }).click();
  await expect(page.locator(".form-error")).toBeVisible();
  await expect(page.getByRole("button", { name: /Try again/ })).toBeEnabled();
  await expect(page.getByLabel("Message")).toHaveValue(
    "A rate-limited message must stay editable.",
  );
});

test("real backend accepts the contact message, deduplicates a replay and rejects key reuse", async ({
  page,
}) => {
  test.skip(process.env.E2E_D1 !== "1", "E2E_D1=1 is not set");
  const email = `e2e+${Date.now()}-${test.info().project.name}@example.com`;
  const message = `E2E contact message ${Date.now()} for ${test.info().project.name}.`;
  const forwardedFor = `203.0.113.${Math.floor(Math.random() * 200) + 1}`;
  let submitted: Record<string, unknown> | undefined;
  page.on("request", (request) => {
    if (!submitted && request.url().endsWith("/api/contact") && request.method() === "POST") {
      submitted = request.postDataJSON() as Record<string, unknown>;
    }
  });
  await page.setExtraHTTPHeaders({ "x-forwarded-for": forwardedFor });
  await page.goto("/en");
  await page.locator(".nav-links").getByRole("button", { name: "Contact" }).click();
  await page.waitForTimeout(3200);
  await page.getByLabel("Your name").fill("E2E sender");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Message").fill(message);
  await page.getByRole("checkbox", { name: /Privacy Policy/ }).check();
  await page.getByRole("button", { name: /Send message/ }).click();
  await expect(page.getByText(/Message received/)).toBeVisible();
  expect(submitted?.idempotencyKey).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
  expect(submitted?.privacyConsent).toBe(true);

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

  const rows = d1Rows<{ status: string; locale: string; message: string; client_hash: string }>(
    `select status, locale, message, client_hash from contact_messages where email = '${escapeSql(email)}' order by created_at desc`,
  );
  expect(rows).toHaveLength(1);
  expect(rows[0]?.status).toBe("new");
  expect(rows[0]?.locale).toBe("en");
  expect(rows[0]?.message).toBe(message);
  d1Exec(`delete from contact_messages where email = '${escapeSql(email)}'`);
  d1Exec(
    `delete from contact_rate_limits where client_hash = '${escapeSql(rows[0]?.client_hash ?? "")}'`,
  );
});

test("concurrent contact retries persist one message and consume one quota slot", async ({
  page,
}) => {
  test.skip(process.env.E2E_D1 !== "1", "E2E_D1=1 is not set");
  const email = `e2e-race+${Date.now()}-${test.info().project.name}@example.com`;
  const forwardedFor = `198.51.${Math.floor(Math.random() * 200) + 1}.${Math.floor(Math.random() * 200) + 1}`;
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
  await page.locator(".nav-links").getByRole("button", { name: "Contact" }).click();
  await page.getByLabel("Your name").fill("Concurrent Sender");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Message").fill("A concurrent replay must use only one quota slot.");
  await page.getByRole("checkbox", { name: /Privacy Policy/ }).check();
  await page.getByRole("button", { name: /Send message/ }).click();
  await expect(page.locator(".form-error")).toBeVisible();
  expect(submitted?.idempotencyKey).toBeTruthy();
  await page.unroute("**/api/contact");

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

    const rows = d1Rows<{ client_hash: string }>(
      `select client_hash from contact_messages where email = '${escapeSql(email)}'`,
    );
    expect(rows).toHaveLength(1);
    const limits = d1Rows<{ window_minutes: number; count: number }>(
      `select window_minutes, count from contact_rate_limits where client_hash = '${escapeSql(rows[0]!.client_hash)}'`,
    );
    expect(limits).toHaveLength(2);
    expect(limits.map((limit) => limit.count)).toEqual([1, 1]);
  } finally {
    const clients = d1Rows<{ client_hash: string }>(
      `select distinct client_hash from contact_messages where email = '${escapeSql(email)}'`,
    );
    d1Exec(`delete from contact_messages where email = '${escapeSql(email)}'`);
    for (const client of clients) {
      d1Exec(
        `delete from contact_rate_limits where client_hash = '${escapeSql(client.client_hash)}'`,
      );
    }
  }
});

test("control boundaries meet non-text contrast on public and admin", async ({ page }) => {
  await page.goto("/en");
  await page.locator(".nav-links").getByRole("button", { name: "Contact" }).click();
  for (const selector of [".contact-form .field input", ".contact-form .field textarea"]) {
    expect(await controlContrast(page, selector), selector).toBeGreaterThanOrEqual(3);
  }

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

test("admin login form may follow the GitHub redirect under the content security policy", async ({
  context,
  page,
}) => {
  // Browsers enforce form-action on redirects as well: the form's target is
  // same-origin, but it answers with a redirect to github.com. That hop is
  // stubbed over CDP because page.route() never sees redirect targets.
  const cdp = await context.newCDPSession(page);
  await cdp.send("Fetch.enable", {
    patterns: [{ urlPattern: "https://github.com/*", requestStage: "Request" }],
  });
  cdp.on("Fetch.requestPaused", (event) =>
    cdp.send("Fetch.fulfillRequest", {
      requestId: event.requestId,
      responseCode: 200,
      responseHeaders: [{ name: "Content-Type", value: "text/html; charset=utf-8" }],
      body: Buffer.from("<title>GitHub</title>").toString("base64"),
    }),
  );

  const login = await page.goto("/admin/login");
  expect(login?.headers()["content-security-policy"]).toMatch(
    /form-action [^;]*https:\/\/github\.com/,
  );
  await page.getByRole("button", { name: "Continue with GitHub" }).click();
  await expect(page).toHaveURL(/^https:\/\/github\.com\/login\/oauth\/authorize\?/);
  await expect(page).toHaveTitle("GitHub");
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
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This dossier does not exist.");
  await expect(page.getByRole("link", { name: "Back to the index" })).toHaveAttribute(
    "href",
    "/en",
  );
});

test("renders the branded 404 on unprefixed unknown paths", async ({ page }) => {
  for (const path of ["/g", "/g/deeper"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(page.locator("html"), path).toHaveAttribute("lang", "vi");
    await expect(page.getByRole("heading", { level: 1 }), path).toHaveText(
      "Không tìm thấy trang này.",
    );
    await expect(page.getByRole("link", { name: "Về bảng chỉ mục" }), path).toHaveAttribute(
      "href",
      "/vi",
    );
    await expect(page.locator("body"), path).not.toContainText("This page could not be found");
  }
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
  await page.locator(".nav-links").getByRole("button", { name: "Contact" }).click();
  await page.getByLabel("Your name").fill("Double Submit");
  await page.getByLabel("Email").fill("double@example.com");
  await page.getByLabel("Message").fill("Only one request should be sent.");
  await page.getByRole("checkbox", { name: /Privacy Policy/ }).check();
  await page.evaluate(() => {
    const form = document.querySelector<HTMLFormElement>(".contact-form");
    form?.requestSubmit();
    form?.requestSubmit();
  });
  await expect(page.getByText(/Message received/)).toBeVisible();
  await expect(page.locator(".contact-success")).toBeFocused();
  expect(requests).toBe(1);
  await page.keyboard.press("Escape");
  await expect(page.locator(".nav-links").getByRole("button", { name: "Contact" })).toBeFocused();
});

test.describe("mobile contact form", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("uses 16px form controls to avoid iOS focus zoom", async ({ page }) => {
    await page.goto("/vi");
    await page.locator(".nav-links").getByRole("button", { name: "Liên hệ" }).click();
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

  test("reduces motion durations across interactive controls", async ({ page }) => {
    await page.goto("/vi");
    const duration = await page
      .locator(".ledger-row")
      .first()
      .evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(parseFloat(duration)).toBeLessThanOrEqual(0.01);
  });
});

test("keeps interactive controls at or above 44px at 390 and 1440", async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/vi");
    await page.locator('.rail-controls .pill-control[aria-controls="audio-popover"]').click();

    const homeSelectors = [
      ".wordmark",
      ".nav-btn",
      ".pill-control",
      ".locale-btn",
      ".hero-actions .btn-primary",
      ".hero-actions .btn-text",
      ".filter-chip",
      ".ledger-row",
      "#audio-popover .btn-ink-sm",
      ".footer-links a",
      ".footer-links button",
    ];
    for (const selector of homeSelectors) {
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

    if ((await page.locator("#audio-popover .track-item").count()) > 0) {
      const trackSizes = await page.locator("#audio-popover .track-item").evaluateAll((nodes) =>
        nodes.map((node) => {
          const rect = node.getBoundingClientRect();
          return { width: rect.width, height: rect.height };
        }),
      );
      for (const size of trackSizes) {
        expect(size.width, `#audio-popover .track-item width at ${width}px`).toBeGreaterThanOrEqual(
          44,
        );
        expect(
          size.height,
          `#audio-popover .track-item height at ${width}px`,
        ).toBeGreaterThanOrEqual(44);
      }
    }

    await page.keyboard.press("Escape");
    await page.locator(".nav-links").getByRole("button", { name: "Hồ sơ" }).click();
    await expect(page.locator(".about-sheet")).toBeVisible();
    for (const selector of [".about-sheet .icon-close", ".about-social .social-link"]) {
      const box = await page.locator(selector).first().boundingBox();
      expect(box?.width ?? 0, `${selector} width at ${width}px`).toBeGreaterThanOrEqual(44);
      expect(box?.height ?? 0, `${selector} height at ${width}px`).toBeGreaterThanOrEqual(44);
    }
    await page.keyboard.press("Escape");

    await page.goto("/vi/work/nian-home");
    for (const selector of [".back-btn", ".pager-card"]) {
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
  }
});

test("has no horizontal overflow from 320 to 1440", async ({ page }) => {
  for (const width of [320, 360, 390, 430, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const url of ["/vi", "/vi/work/nian-home", "/admin/login"]) {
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
  expect(await runAxe(page), "home").toEqual([]);

  await page.locator(".nav-links").getByRole("button", { name: "Liên hệ" }).click();
  await expect(page.getByRole("dialog", { name: "Trò chuyện với Nian" })).toBeVisible();
  expect(await runAxe(page), "contact").toEqual([]);
  await page.keyboard.press("Escape");

  await page.locator(".nav-links").getByRole("button", { name: "Hồ sơ" }).click();
  await expect(page.locator(".about-sheet")).toBeVisible();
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

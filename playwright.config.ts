import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const port = new URL(baseURL).port || "3000";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  // Both device projects share one local D1 SQLite file (and the server
  // process); serial workers avoid SQLITE_BUSY races between direct DB helpers
  // and concurrent API requests.
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL, trace: "on-first-retry" },
  webServer: {
    // E2E runs against the built Worker (vite build + vite preview); the Vite
    // dev server serves unbundled modules, so clicks right after navigation can
    // race React hydration.
    command: `node_modules/.bin/vite build && node_modules/.bin/vite preview --port ${port}`,
    url: `${baseURL}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});

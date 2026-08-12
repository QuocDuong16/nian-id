import { expect, test } from "@playwright/test";

test("exposes Prometheus RED metrics at /metrics", async ({ request }) => {
  // Generate application traffic first so the counters and the templated
  // route label are populated by the instrumentation hook.
  const home = await request.get("/vi");
  expect(home.ok()).toBeTruthy();

  const response = await request.get("/metrics");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("text/plain");
  const body = await response.text();
  expect(body).toContain("# TYPE http_requests_total counter");
  expect(body).toContain("# TYPE http_request_duration_seconds histogram");
  expect(body).toContain("# TYPE http_requests_in_flight gauge");
  expect(body).toContain('route="/{locale}"');
  expect(body).not.toContain('route="/vi"');
});

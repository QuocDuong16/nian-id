import { describe, expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import path from "node:path";
import {
  METRICS_PATH,
  ROUTE_TEMPLATES,
  UNMATCHED_ROUTE,
  isTrackedPath,
  normalizeMethod,
  routeTemplateFor,
} from "./routes";

describe("route template resolution", () => {
  test("maps concrete paths to their registered templates", () => {
    expect(routeTemplateFor("/")).toBe("/");
    expect(routeTemplateFor("/vi")).toBe("/{locale}");
    expect(routeTemplateFor("/en")).toBe("/{locale}");
    expect(routeTemplateFor("/en/work/solar-system")).toBe("/{locale}/work/{slug}");
    expect(routeTemplateFor("/admin")).toBe("/admin");
    expect(routeTemplateFor("/admin/login")).toBe("/admin/login");
    expect(routeTemplateFor("/admin/projects")).toBe("/admin/projects");
    expect(routeTemplateFor("/admin/projects/new")).toBe("/admin/projects/new");
    expect(routeTemplateFor("/admin/capabilities")).toBe("/admin/capabilities");
    expect(routeTemplateFor("/admin/media")).toBe("/admin/media");
    expect(routeTemplateFor("/admin/messages")).toBe("/admin/messages");
    expect(routeTemplateFor("/admin/profile")).toBe("/admin/profile");
    expect(routeTemplateFor("/admin/socials")).toBe("/admin/socials");
    expect(routeTemplateFor("/admin/tracks")).toBe("/admin/tracks");
    expect(routeTemplateFor("/api/health")).toBe("/api/health");
    expect(routeTemplateFor("/api/contact")).toBe("/api/contact");
    expect(routeTemplateFor("/api/admin/media/uploads")).toBe("/api/admin/media/uploads");
    expect(routeTemplateFor("/robots.txt")).toBe("/robots.txt");
    expect(routeTemplateFor("/sitemap.xml")).toBe("/sitemap.xml");
    expect(routeTemplateFor("/icon.svg")).toBe("/icon.svg");
    expect(routeTemplateFor("/opengraph-image")).toBe("/opengraph-image");
  });

  test("collapses dynamic segments into one registered template", () => {
    expect(routeTemplateFor("/vi")).toBe("/{locale}");
    expect(routeTemplateFor("/fr")).toBe("/{locale}");
    expect(routeTemplateFor("/vi/work/project-a")).toBe("/{locale}/work/{slug}");
    expect(routeTemplateFor("/en/work/some-other-slug")).toBe("/{locale}/work/{slug}");
    expect(routeTemplateFor("/admin/projects/111")).toBe("/admin/projects/{id}");
    expect(routeTemplateFor("/admin/projects/222")).toBe("/admin/projects/{id}");
    expect(routeTemplateFor("/api/auth/session")).toBe("/api/auth/{...nextauth}");
    expect(routeTemplateFor("/api/auth/callback/github")).toBe("/api/auth/{...nextauth}");
  });

  test("never leaks raw dynamic values or unknown paths", () => {
    expect(routeTemplateFor("/users/111")).toBe(UNMATCHED_ROUTE);
    expect(routeTemplateFor("/users/222")).toBe(UNMATCHED_ROUTE);
    expect(routeTemplateFor("/vi/work")).toBe(UNMATCHED_ROUTE);
    expect(routeTemplateFor("/api/auth")).toBe(UNMATCHED_ROUTE);
    expect(routeTemplateFor("/_next/static/chunks/abc123def.js")).toBe(UNMATCHED_ROUTE);
    expect(routeTemplateFor("/unknown/path?q=1")).toBe(UNMATCHED_ROUTE);
  });

  test("normalizes trailing slashes and stays within the template set", () => {
    expect(routeTemplateFor("/vi/")).toBe("/{locale}");
    expect(routeTemplateFor("/admin/projects/")).toBe("/admin/projects");
    expect(routeTemplateFor("/admin/projects/111/")).toBe("/admin/projects/{id}");
  });

  test("route templates are unique and bounded", () => {
    expect(new Set(ROUTE_TEMPLATES).size).toBe(ROUTE_TEMPLATES.length);
    expect(ROUTE_TEMPLATES.every((template) => !/\s/.test(template))).toBe(true);
  });
});

describe("method normalization", () => {
  test("keeps the bounded set verbatim", () => {
    for (const method of ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]) {
      expect(normalizeMethod(method)).toBe(method);
    }
  });

  test("collapses arbitrary methods to OTHER", () => {
    expect(normalizeMethod("BREW")).toBe("OTHER");
    expect(normalizeMethod("PURGE")).toBe("OTHER");
    expect(normalizeMethod("get")).toBe("OTHER");
    expect(normalizeMethod(undefined)).toBe("OTHER");
  });
});

describe("tracked paths", () => {
  test("excludes the scrape endpoint and Next.js static assets", () => {
    expect(isTrackedPath(METRICS_PATH)).toBe(false);
    expect(isTrackedPath("/metrics")).toBe(false);
    expect(isTrackedPath("/_next/static/chunks/abc123.js")).toBe(false);
    expect(isTrackedPath("/_next/image")).toBe(false);
  });

  test("tracks application paths", () => {
    expect(isTrackedPath("/")).toBe(true);
    expect(isTrackedPath("/vi")).toBe(true);
    expect(isTrackedPath("/api/health")).toBe(true);
    expect(isTrackedPath("/robots.txt")).toBe(true);
  });
});

describe("route template parity with src/app", () => {
  function walk(dir: string): string[] {
    const files: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) files.push(...walk(full));
      else files.push(full);
    }
    return files;
  }

  function routeTemplateFromFile(file: string): string {
    const relative = path.relative(path.join(import.meta.dir, "../../app"), file);
    const segments = relative.split(path.sep).filter((segment) => !/^\(.+\)$/.test(segment));
    const filename = segments.at(-1)!;
    let template: string;
    if (filename === "page.tsx" || filename === "route.ts") {
      template = "/" + segments.slice(0, -1).join("/");
    } else if (filename === "not-found.tsx") {
      template = "/_not-found";
    } else if (filename === "robots.ts") {
      template = "/robots.txt";
    } else if (filename === "sitemap.ts") {
      template = "/sitemap.xml";
    } else if (filename === "icon.svg") {
      template = "/icon.svg";
    } else if (filename === "opengraph-image.tsx") {
      template = "/opengraph-image";
    } else {
      return "";
    }
    return template.replace(/\[([^\[\]]+)\]/g, "{$1}");
  }

  test("every route in src/app has a registered template", () => {
    const appDir = path.join(import.meta.dir, "../../app");
    const templates = walk(appDir)
      .map(routeTemplateFromFile)
      .filter(Boolean)
      // The scrape endpoint is deliberately excluded from RED metrics, so it
      // has no route template of its own.
      .filter((template) => template !== METRICS_PATH);
    expect(templates.length).toBeGreaterThan(0);
    for (const template of templates) {
      expect(ROUTE_TEMPLATES, `missing route template for ${template}`).toContain(template);
    }
  });
});

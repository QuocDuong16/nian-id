/**
 * Route templating for Prometheus RED metrics.
 *
 * The observability contract (obs.niand.io.vn/docs/application-integration.md)
 * requires the `route` label to be a bounded registered route template such as
 * `/api/v1/users/{id}` — never a raw path, query string or user id. The
 * templates below mirror the Next.js app routes (dynamic segments `[x]` are
 * exposed as `{x}`); every other pathname resolves to `unmatched`.
 */

/** Path of the Prometheus scrape endpoint, excluded from RED metrics. */
export const METRICS_PATH = "/metrics";

export const UNMATCHED_ROUTE = "unmatched";

export const ROUTE_TEMPLATES: readonly string[] = [
  "/",
  "/{locale}",
  "/{locale}/work/{slug}",
  "/admin",
  "/admin/login",
  "/admin/capabilities",
  "/admin/media",
  "/admin/messages",
  "/admin/profile",
  "/admin/projects",
  "/admin/projects/new",
  "/admin/projects/{id}",
  "/admin/socials",
  "/admin/tracks",
  "/api/admin/media/uploads",
  "/api/auth/{...nextauth}",
  "/api/contact",
  "/api/health",
  "/icon.svg",
  "/opengraph-image",
  "/robots.txt",
  "/sitemap.xml",
  "/_not-found",
  "/_global-error",
];

const DYNAMIC_SEGMENT = /^\{[^{}]+\}$/;
const CATCH_ALL_SEGMENT = /^\{\.\.\.[^{}]+\}$/;

const ALLOWED_METHODS = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]);

/**
 * Bounded `method` label: any unrecognized or missing method collapses to
 * `OTHER` so the label set stays within the contract's allowed values.
 */
export function normalizeMethod(method: string | undefined): string {
  return method && ALLOWED_METHODS.has(method) ? method : "OTHER";
}

/**
 * Paths that must never appear in RED metrics: the scrape endpoint itself, and
 * Next.js static assets under /_next/ whose hashed filenames would otherwise
 * flood the `unmatched` route bucket.
 */
export function isTrackedPath(pathname: string): boolean {
  return pathname !== METRICS_PATH && !pathname.startsWith("/_next/");
}

function templateSegments(template: string): string[] {
  return template.split("/").slice(1);
}

function matchesTemplate(template: string, segments: readonly string[]): boolean {
  const tpl = templateSegments(template);
  let index = 0;
  for (const part of tpl) {
    if (CATCH_ALL_SEGMENT.test(part)) {
      // Next.js catch-all `[...x]` matches one or more segments.
      return index < segments.length;
    }
    const segment = segments[index];
    if (segment === undefined) return false;
    if (!DYNAMIC_SEGMENT.test(part) && part !== segment) return false;
    index += 1;
  }
  return index === segments.length;
}

/** Templates are matched in order, so more specific (literal) routes win over
 *  dynamic ones: `/admin` must beat `/{locale}` for the pathname `/admin`. */
function specificity(template: string): number {
  return templateSegments(template).filter((part) => !DYNAMIC_SEGMENT.test(part)).length;
}

/** Sorted copy used for matching; the exported list stays in declaration order. */
const MATCH_ORDER: readonly string[] = [...ROUTE_TEMPLATES].sort(
  (a, b) => specificity(b) - specificity(a),
);

/** Resolves a request pathname to its registered route template, or `unmatched`. */
export function routeTemplateFor(pathname: string): string {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const segments = normalized.split("/").slice(1);
  for (const template of MATCH_ORDER) {
    if (matchesTemplate(template, segments)) return template;
  }
  return UNMATCHED_ROUTE;
}

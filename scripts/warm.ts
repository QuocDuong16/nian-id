// Warms public ISR pages in Workers Response Store after a deploy so the first
// visitor (and social crawlers) does not pay the cold-render TTFB.
// Usage: bun run warm [base-url]
export {};

// The Cloudflare response-store adapter recognises this user agent and renders
// the whole document (metadata in <head>) while also storing the page's RSC
// part, so later client-side navigations hit the cache as well.
const WARMUP_USER_AGENT = "vinext-cloudflare-cdn-warm";

const base = (process.argv[2] ?? process.env.APP_URL ?? "https://niand.id.vn").replace(/\/$/, "");
const sitemap = await fetch(`${base}/sitemap.xml`);
if (!sitemap.ok) {
  console.error(`warm: sitemap returned HTTP ${sitemap.status}`);
  process.exit(1);
}
const xml = await sitemap.text();
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map((match) => match[1]?.trim())
  .filter((url): url is string => Boolean(url));
const targets = [...new Set([`${base}/vi`, `${base}/en`, ...urls])];
for (const url of targets) {
  try {
    const response = await fetch(url, { headers: { "user-agent": WARMUP_USER_AGENT } });
    console.log(`${response.status} ${response.headers.get("x-vinext-cache") ?? "-"} ${url}`);
  } catch (error) {
    console.error(`warm failed: ${url}`, error);
  }
}

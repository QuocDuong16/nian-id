import type { NextConfig } from "next";

// Keep CSP scoped to production builds: Vite's dev client needs eval/WebSocket.
const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  // Browsers check form-action on redirects too: the admin sign-in form targets
  // /api/auth/github, which answers with a redirect to GitHub.
  "form-action 'self' https://github.com",
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://static.cloudflareinsights.com https://analytics.niand.io.vn",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "media-src 'self' https:",
  "connect-src 'self' https://challenges.cloudflare.com https://cloudflareinsights.com https://analytics.niand.io.vn",
  "frame-src https://challenges.cloudflare.com",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Content-Security-Policy", value: csp }]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Public pages are ISR-cached: the first render (usually a plain browser) is
  // stored and then served to every later visitor, so streamed metadata left at
  // the end of <body> would also reach crawlers that never run JS. Match every
  // user agent to keep <title>, canonical and Open Graph blocking in <head>;
  // generateMetadata resolves from the same data promise as the page, so this
  // adds no extra fetch.
  htmlLimitedBots: /.*/,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;

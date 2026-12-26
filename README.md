# niand.id.vn — Nian ID

Portfolio song ngữ theo phong cách **Editorial Dossier & Paper Index**, tích hợp Web Audio thủ tục, CMS quản trị riêng và dữ liệu D1 — chạy hoàn toàn trên **Cloudflare Workers** (gói Free là đủ). File `nian_editorial_dossier_paper_index.html` là tài liệu đối chiếu thiết kế; ứng dụng production không serve hoặc import file này.

## Vì sao stack này

- **Vinext + Vite 8 + Cloudflare Vite plugin** (`vinext`, `vite`, `@cloudflare/vite-plugin`): reimplementation API Next.js chạy trực tiếp trên Workers; dev/build bằng Vite (không dùng `next build`), `vinext check` báo **100% compatible (0 issues)** cho repo này.
- **Cloudflare `cf` CLI** (`cloudflare.config.ts`): quản lý Worker, bindings, vars/secrets, migrations và deploy; không còn `wrangler.jsonc` / `open-next.config.ts`.
- **Cloudflare D1** (SQLite) là nguồn dữ liệu duy nhất: 21 bảng nội dung/CMS, contact inbox (kèm bằng chứng đồng ý `consent_at`/`consent_version`) và rate limit. Schema + migration Drizzle nằm trong `src/db/schema` và `drizzle/migrations`.
- **Cloudflare R2**: bucket `nian-media` (`MEDIA_BUCKET`) cho media, upload stream qua Worker route (không cần presigned URL/CORS); bucket `nian-id-response-store-cache-bodies` do Workers Response Store tự tạo cho cache.
- **Workers Response Store (self-contained)** qua `@vinext/cloudflare`: Workers Cache + R2 + Durable Object SQLite trong cùng Worker, xử lý cả HTML response cache (ISR) lẫn data cache (`unstable_cache`, `revalidateTag`, `revalidatePath`).
- **Cloudflare Images Free** (`IMAGES` binding + `imagesOptimizer()`) được cấu hình sẵn cho `next/image`; ảnh cover dự án hiện là WebP tĩnh đã tối ưu trong `public/plates/` (34–90 KB) để tránh phụ thuộc biến đổi runtime.
- **GitHub OAuth tự viết** thay NextAuth: route handlers `/api/auth/github` + `/api/auth/callback/github`, session cookie ký HMAC-SHA256 bằng `AUTH_SECRET` (8 giờ), allowlist numeric GitHub ID. Không còn dependency `next-auth`.
- **Turnstile** (tuỳ chọn) + HMAC form token + honeypot + rate limit D1 + **đồng ý xử lý dữ liệu cá nhân** bảo vệ contact form; chính sách tại `/vi/privacy` / `/en/privacy` (`/` và `/privacy` redirect 308 về bản tiếng Việt mặc định). Telegram chỉ nhận metadata cảnh báo, không nhận họ tên/email/nội dung.
- **Workers Logs** + **Analytics Engine** (`nian_id_events`) cho observability; **Bun 1.5.0** làm package manager/runtime cho scripts.

## Chạy local

Yêu cầu Bun 1.5.0+ và Node 26.15.1+ (CLI `cf` không chạy trên Bun — các script gọi binary `cf` của Node).

```bash
cp .dev.vars.example .dev.vars  # secrets cho `vite dev` / `vite preview`
bun install --frozen-lockfile
bun run db:migrate:local        # cf d1 migrations apply … --local (state: .cloudflare/state)
bun run db:seed                 # seed nội dung song ngữ vào SQLite local qua bun:sqlite
bun run dev                     # vite dev → http://localhost:3000
```

Không có `.env`: Worker chỉ đọc bindings khai báo trong `cloudflare.config.ts`; mọi giá trị khác nhau giữa local/production (`APP_URL`, `MEDIA_PUBLIC_BASE_URL`, `UMAMI_*`, `TURNSTILE_*`, auth, Telegram) đều là secret bindings. Local lấy giá trị từ `.dev.vars` (copy từ `.dev.vars.example`); production lấy từ secrets đã upload bằng `.env.production`. Các giá trị cố định (`MEDIA_BUCKET_NAME`, `JPL_HORIZONS_URL`, `EPHEMERIS_MAX_STALE_HOURS`, `LOG_LEVEL`) nằm trực tiếp trong `cloudflare.config.ts`.

Mở `http://localhost:3000`. CMS ở `/admin`; tạo GitHub OAuth app với callback `http://localhost:3000/api/auth/callback/github`, rồi điền `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` và numeric GitHub user ID trong `ADMIN_GITHUB_IDS` vào `.dev.vars`.

Xem thử bản build trên runtime Workers local:

```bash
bun run build      # vite build (+ sinh .cloudflare/types)
bun run start      # vite preview → http://localhost:4173
# hoặc gộp: bun run preview
```

## Kiểm thử

```bash
bun run check      # format, ESLint, TypeScript strict, unit tests
bun run typecheck  # cf workers types && tsc --noEmit
bun run build      # vinext/vite production build
bun run test:e2e   # Playwright — tự build + vite preview trên cổng 3000
E2E_D1=1 bun run test:e2e   # bật thêm 2 test DB (đọc/ghi trực tiếp SQLite local)
node_modules/.bin/vinext check   # báo cáo tương thích vinext
```

`make quality-check` là mirror của CI (cấm `eslint-disable`, lint, format, typecheck, unit tests, build, `bun audit --prod`). E2E chạy trên bản Worker đã build (`vite build && vite preview`) vì Vite dev phục vụ module chưa bundle nên click ngay sau khi điều hướng có thể xảy ra trước hydration.

CI (`.github/workflows/ci.yml`) gồm `Quality gate (lint, format, types, tests, build, audit)` và `Cloudflare Workers build` (apply D1 migrations local + `vite build`). Hai tên job này là required status checks của branch protection.

## Deploy lên Cloudflare (gói Free)

1. Đăng nhập: `npx cf auth login` (hoặc `CLOUDFLARE_API_TOKEN`). `cf` mặc định thao tác **remote**; chỉ thêm `--local` khi muốn mô phỏng local.
2. D1 `nian-id` đã tạo (UUID `68716e39-688e-4679-8cdc-815395aeee8d`) và ghi sẵn trong `cloudflare.config.ts`, `package.json` (`db:migrate:*`), `scripts/backup.ts`; local dev dùng cùng UUID làm khoá mô phỏng trong `.cloudflare/state`. Nếu tạo DB mới: `npx cf d1 create --name nian-id` rồi thay UUID ở 3 chỗ trên (hoặc override `D1_DATABASE_ID`).
3. R2 buckets đã tạo: `nian-media` (media) và `nian-id-response-store-cache-bodies` (Response Store cache). Dựng lại account thì `npx cf r2 buckets create --name <bucket>`. Media phục vụ **cùng domain** qua Worker route `/media/*` (đọc R2 binding, có Range/ETag/immutable cache) — `MEDIA_PUBLIC_BASE_URL=https://niand.id.vn/media`; không cần R2 custom domain hay `r2.dev`. `media.niand.id.vn` (host cũ) và `www.niand.id.vn` redirect 308 về `niand.id.vn`.
4. `.env.production` (gitignored, cùng bộ key với `.dev.vars.example`) chứa toàn bộ **Worker secrets** (`bindings.secret()`): `APP_URL`, `MEDIA_PUBLIC_BASE_URL`, `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, `ADMIN_GITHUB_IDS`, `CONTACT_HASH_SECRET`, `TELEGRAM_*`, `UMAMI_*`, `TURNSTILE_*`. Tích hợp tắt để `-` (`src/server/env.ts` coi `-` là undefined).
5. Deploy:
   ```bash
   bun run build
   # lần đầu / khi đổi secret:
   npx cf deploy --prebuilt --mode production --secrets-file .env.production
   # các lần sau (secrets giữ nguyên trên Worker):
   bun run deploy
   ```
6. Apply migration và nạp dữ liệu remote:
   ```bash
   bun run db:migrate:remote        # cf d1 migrations apply <uuid> --dir=drizzle/migrations (mặc định remote)
   bun run db:migrate:local && bun run db:seed
   bun run backup nian-id backups --local   # backups/<ts>/nian-id-data.sql, đã sắp thứ tự FK
   SQL=$(grep -v '^--' backups/<ts>/nian-id-data.sql | sed '/^$/d')
   npx cf d1 query 68716e39-688e-4679-8cdc-815395aeee8d --sql "$SQL"
   ```
   Dữ liệu PostgreSQL cũ chuyển tương tự (UUID → text, timestamptz → epoch ms, jsonb → chuỗi JSON, enum → text). D1 Time Travel 7 ngày hỗ trợ rollback.
7. GitHub OAuth callback: ưu tiên `https://niand.id.vn/api/auth/callback/github` (theo `APP_URL` production). Nếu bật Turnstile, tạo widget rồi đặt `TURNSTILE_SITE_KEY`/`TURNSTILE_SECRET_KEY` trong `.env.production` (bỏ `-`) và upload lại bằng `--secrets-file`. Nên thêm 1 WAF Rate Limiting rule (Free có 1 rule) chặn `/api/contact`.

Domain đang chạy: Worker custom domains `niand.id.vn`, `www.niand.id.vn`, `media.niand.id.vn` (`www` → apex 308; `media` cũ → `niand.id.vn/media/...` 308); `home.niand.id.vn` vẫn trỏ tunnel NianHome, không đụng. Kiểm tra sau deploy: `GET https://niand.id.vn/api/health` → `{"status":"ok","database":"ready"}`; `/vi`, `/en`, `/vi/work/thofleur`, `/admin/login`, upload media, contact form.

## Chặn chi phí R2 (gói Free)

Cloudflare **không có hard spending cap cho R2** (spending limit chỉ có cho Workers/Durable Objects; budget alerts chỉ gửi email). R2 Free: **10 GB-month storage, 1M Class A + 10M Class B ops/tháng**, egress 0đ; vượt hạn mức sẽ bị tính phí nếu account có payment method. Repo giữ usage dưới xa ngưỡng bằng nhiều lớp:

- **Quota upload trong app** (`src/app/api/admin/media/uploads/route.ts`): tổng media chưa xoá tối đa **4 GiB** (`MEDIA_STORAGE_QUOTA_BYTES=4294967296`) và **2.000 asset** (`MEDIA_ASSET_LIMIT`), vượt trả HTTP 403. Chỉ admin đã đăng nhập mới upload được.
- **Cache-Control immutable** trên mọi object R2 (`public, max-age=31536000, immutable`): media được edge cache phục vụ, R2 Class B gần như chỉ tốn lần miss đầu.
- **Lifecycle rules**: cache bucket `nian-id-response-store-cache-bodies` tự xoá object sau **3 ngày**; cả 2 bucket abort multipart upload dở sau **1 ngày** (media bucket không auto-delete nội dung).
- **Workers Free** giới hạn 100k request/ngày → data-cache đọc từ R2 tối đa ~2 key/request ⇒ ~6M Class B/tháng (dưới 10M); uploads admin-only nên Class A chỉ vài nghìn.
- **Cloudflare Images Free**: 5.000 unique transformations/tháng; vượt chỉ trả lỗi `9422` cho ảnh mới, ảnh cached vẫn chạy — không phát sinh phí.
- Media phục vụ cùng domain qua `/media/*` (không bật `r2.dev`, không cần R2 custom domain); response có `Cache-Control` + `Cloudflare-CDN-Cache-Control` immutable, `ETag`, `Range` (206) cho audio. Nên thêm 1 WAF Rate Limiting rule cho `/media/*` hoặc `/api/contact` (Free có 1 rule).
- Theo dõi: Dashboard → **Billing → Budget alerts** (ví dụ ngưỡng 1 USD, chỉ cảnh báo) và **R2 → Metrics**.

## Cấu hình Cloudflare (`cloudflare.config.ts`)

- Worker `nian-id`, entrypoint `vinext/server/fetch-handler`, `compatibilityDate` 2026-12-24, `nodejs_compat`, Workers Logs bật (`observability`).
- Bindings: `DB` (D1 `nian-id`), `MEDIA_BUCKET` (R2 `nian-media`), `IMAGES` (Cloudflare Images), `ANALYTICS` (Analytics Engine dataset `nian_id_events`), `ASSETS`.
- Response Store self-contained (`createWorkersResponseStoreSelfContainedConfig`) thêm `CACHE_BODIES` (R2 `nian-id-response-store-cache-bodies`), `CACHE_METADATA` (Durable Object `CacheMetadata`), `ResponseStoreBinding`, `CF_VERSION_METADATA` và bật cache trong Vite config (`responseStoreAdapter({ mode: "self-contained" })`).
- Giá trị cố định dùng `bindings.text()`: `MEDIA_BUCKET_NAME=nian-media`, `JPL_HORIZONS_URL`, `EPHEMERIS_MAX_STALE_HOURS=48`, `LOG_LEVEL=info`.
- Giá trị khác nhau giữa local/production dùng `bindings.secret()`: `APP_URL`, `MEDIA_PUBLIC_BASE_URL`, `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, `ADMIN_GITHUB_IDS`, `CONTACT_HASH_SECRET`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `UMAMI_*`, `TURNSTILE_*`. Local nạp từ `.dev.vars`; production nạp từ `.env.production` một lần khi deploy. Optional integration để `-` (được `src/server/env.ts` coi là tắt).
- D1 UUID nằm sẵn trong `cloudflare.config.ts`, `package.json`, `scripts/backup.ts`; `D1_DATABASE_ID` chỉ dùng khi muốn override.
- `vite.config.ts`: `vinext({ cache: responseStoreAdapter({ mode: "self-contained" }), images: { optimizer: imagesOptimizer() } })` + `cloudflare()` plugin.

## Caching & hiệu năng

- Các route công khai (`/[locale]`, `/[locale]/privacy`, `/[locale]/work/[slug]` cho 6 dự án) là **ISR** (`revalidate = 3600`, privacy `86400`) trong **Workers Response Store** — HTML được lưu và phục vụ `x-vinext-cache: HIT`, không render lại D1/SSR mỗi request. Root layout công khai nằm tại `src/app/[locale]/layout.tsx`, admin root tại `src/app/admin/layout.tsx` (không còn root layout dùng chung gọi `headers()`). Sau deploy chạy `bun run warm` để nạp cache cho toàn bộ 16 URL công khai.
- Metadata (`<title>`, canonical, hreflang, Open Graph, Twitter) luôn render **blocking trong `<head>` cho mọi user agent** nhờ `htmlLimitedBots: /.*/` trong `next.config.ts`. ISR lưu đúng lượt render MISS đầu tiên (thường đến từ một trình duyệt thường) rồi phục vụ lại cho mọi lượt sau, nên nếu để Vinext stream metadata theo mặc định thì bản cache sẽ có `<head>` trống và crawler không chạy JS (Zalo, Facebook, Telegram) không đọc được tiêu đề/ảnh preview. `generateMetadata` dùng chung promise dữ liệu với page nên việc chặn này không thêm request nào. E2E `keeps title, canonical and Open Graph inside <head>` khoá hành vi này.
- Cache key của Response Store gồm `buildId`, nên **mỗi lần deploy toàn bộ 16 URL đều lạnh**; `scripts/warm.ts` gửi `User-Agent: vinext-cloudflare-cdn-warm` để adapter render trọn document và nạp cả phần HTML lẫn payload RSC (điều hướng client-side cũng `HIT`). Yếu tố duy nhất còn stream metadata là request không có header `User-Agent`.
- `src/proxy.ts` chỉ redirect host/locale và **không ghi lại request headers** (`NextResponse.next()`), vì header mutation qua proxy khiến Vinext bỏ qua cache HTML (`BYPASS`). Contact token được lấy lazy từ `/api/contact/token` khi mở drawer thay vì nhúng vào layout.
- Public repository (`src/server/repositories/portfolio.ts`) vẫn cache dữ liệu bằng `unstable_cache` tag `portfolio` (3600s); admin mutations gọi `revalidateTag("portfolio", "max")` + `revalidatePath` (gồm layout locale, work pattern và privacy). `revalidate*` invalidation đi qua Workers Response Store.
- Ảnh cover dùng `public/plates/*.webp` tĩnh 1200×900 (4:3) kèm biến thể `-720.webp`/`-1000.webp` (WebP q82, tạo bằng sharp). Trang dự án render cover bằng `<img srcSet>` thuần (`plateSrcSet()` + `PLATE_SIZES` trong `src/features/portfolio/editorial-meta.ts`; React tự phát sinh preload kèm `imageSrcSet`) để máy DPR thấp không tải bản 1200w. Ảnh giao diện phụ `*-detail.webp` 1200×750 nằm trong bài với `fetchPriority="low"`. Font chỉ preload 4 file (Be Vietnam Pro 400/500 × latin/vietnamese), Newsreader `preload: false`; Newsreader (6 face, latin normal 128 KiB và latin italic 143 KiB) được **đổi vào đúng một lần** khi mọi face văn bản trang cần đã tải xong (`src/features/portfolio/defer-display-font.ts` + rule `.defer-display-font` trong `globals.css`). Lúc parse HTML, class nằm trên `<html>` nên trình duyệt không tự nạp từng file — việc swap lệch từng file từng gây CLS 0,165 ở trang chủ trên 4G chậm, giờ còn 0,002. Ở trang dự án, font chỉ bắt đầu tải sau khi cover đã hiển thị và CSS đã áp dụng (không tranh băng thông với phần tử LCP). Điều hướng client-side chỉ scope vào nội dung trang mới và bỏ qua khi `document.fonts.check()` báo đủ face. Tab lọc có 0 dự án bị ẩn khỏi giao diện công khai.
- `public/_headers` cache immutable cho `/_next/static/*` và 7 ngày cho `/plates/*`; Workers Static Assets phục vụ `/_next/static/*` trước Worker.
- Media (ảnh/audio CMS) phục vụ tại `https://niand.id.vn/media/public/...` qua route `src/app/media/[...path]/route.ts` đọc R2 `MEDIA_BUCKET` (ETag/304, Range 206, HEAD, immutable cache); `publicMediaUrl()` lưu URL tuyệt đối theo `MEDIA_PUBLIC_BASE_URL`.

## Kiến trúc

```text
cloudflare.config.ts           Typed Worker config (bindings, secrets, response store, logs)
vite.config.ts                 Vinext + Cloudflare Vite plugin + cache/image adapters
src/
  app/                         Next routes, metadata, API, admin server actions
  auth.ts                      GitHub OAuth helpers + HMAC session cookie + requireAdmin()
  db/schema/                   Drizzle D1 schema (SQLite)
  features/
    portfolio/                 Editorial shell, index ledger, essay UI, audio controller
    contact/                   Contact drawer UI + Turnstile widget
    admin/                     CMS form components và R2 uploader
  server/
    cloudflare.ts              Typed Workers bindings (cloudflare:workers env)
    db/client.ts               Lazy D1-backed Drizzle client
    repositories/              Localized portfolio reads (cached)
    services/                  Contact token, R2 storage, Telegram notify, Turnstile
  app/media/[...path]/route.ts Same-domain R2 media delivery (Range/ETag/immutable)
  proxy.ts                     Locale redirect, www/media → niand.id.vn canonical redirects
drizzle/migrations/            Versioned SQLite migrations
scripts/backup.ts              D1 dump (local SQLite or remote cf d1 query) + manifest
e2e/                           Browser acceptance tests
public/plates/                 Static WebP editorial/project plates + detail screenshots
src/app/api/og/                Dynamic 1200×630 OG/Twitter images
src/app/[locale]/privacy/      Bilingual privacy policy
```

D1 quản lý profile, bản dịch VI/EN, About và stats, project/case-study sections, skill/technology, social link, playlist, media metadata, contact inbox, rate limit và mapping data mark.

## Bảo mật và dữ liệu

- Admin dùng GitHub OAuth + **numeric GitHub ID allowlist**; session cookie `nian_admin_session` HttpOnly/SameSite=Lax/Secure trên HTTPS, ký HMAC-SHA256 bằng `AUTH_SECRET`, hết hạn 8 giờ; OAuth state cookie 10 phút chống CSRF. Mọi Server Action/API admin đều gọi lại `requireAdmin()` (`src/auth.ts`).
- Contact form dùng Zod validation (bắt buộc `privacyConsent: true`), signed dwell token lấy từ `/api/contact/token`, same-origin check, honeypot, spam score, idempotency key, giới hạn 5 lần/15 phút và 20 lần/ngày. Mỗi lời nhắn lưu `consent_at` + `consent_version` (`src/lib/privacy.ts`) và dọn rate-limit hết hạn trong cùng batch. Luồng ghi là một `db.batch()` nguyên tử trên D1; request thua race được hoàn lại slot rate limit. IP lấy từ `cf-connecting-ip` (fallback `x-forwarded-for`), không lưu thô — chỉ HMAC hash.
- Trang chính sách quyền riêng tư `/vi/privacy` / `/en/privacy` (phiên bản `2026-12-25`) nêu chủ thể xử lý, dữ liệu thu thập, mục đích/cơ sở pháp lý, thời hạn lưu, chuyển dữ liệu xuyên biên giới (Cloudflare/Telegram), quyền chủ thể dữ liệu và cookie/localStorage. Footer + checkbox đồng ý trên form liên kết trực tiếp tới trang này; mỗi lần gửi phải tích chọn đồng ý với phiên bản đang hiển thị, server từ chối nếu thiếu. Telegram chỉ nhận thông báo metadata (locale/dự án/spam score/thời điểm/mã ngắn), không gửi họ tên, email hay nội dung.
- Turnstile (tuỳ chọn) được xác minh ở server khi có `TURNSTILE_SECRET_KEY`; khi chưa cấu hình, HMAC token + honeypot + rate limit vẫn hoạt động.
- Upload cho phép danh sách MIME hẹp, giới hạn 12 MB ảnh / 35 MB audio, stream vào R2 qua route đã xác thực admin, rồi `head` + kiểm tra kích thước và magic bytes trước khi asset thành `ready`. SVG không được phép.
- Nội dung Markdown không render raw HTML (`skipHtml`). Security headers nằm ở `next.config.ts`, gồm **Content-Security-Policy** production (`default-src 'self'`, cho phép Turnstile, Cloudflare Insights, Umami analytics; `frame-ancestors 'none'`; `object-src 'none'`; `form-action 'self' https://github.com` — trình duyệt kiểm tra `form-action` cả trên redirect, mà form đăng nhập admin (`/api/auth/github`) lại redirect sang GitHub nên bỏ `https://github.com` là login admin vỡ ngay). `robots.txt` mở `Allow: /api/og` trước `Disallow: /api/`. `canonical/hreflang`, JSON-LD (Person trang chủ; CreativeWork + BreadcrumbList trang dự án), sitemap và OG/Twitter metadata (`/api/og`) được cấu hình sẵn. Repo public cho `kestrel` + `anve`; bốn dự án còn lại để `repository_url = NULL` (riêng tư) và UI hiển thị nhãn “Mã nguồn riêng tư — có thể xem demo khi trao đổi”.

## Observability

- **Workers Logs** (Dashboard → Workers → `nian-id` → Logs): access log, Ray ID, status, lỗi; `src/server/log.ts` ghi JSON qua `console.*`. `/api/health` kiểm tra kết nối D1.
- **Analytics Engine** (`ANALYTICS`, dataset `nian_id_events`): events `contact` (`submitted`, `deduplicated`, `rate_limited`, `turnstile_failed`, `idempotency_conflict`) và `media` (`ready`), ghi best-effort qua `src/server/analytics.ts`.

## Backup

```bash
bun run backup                          # export D1 remote → backups/<timestamp>
bun run backup nian-id backups --local  # export D1 local từ .cloudflare/state
```

Lệnh ghi `nian-id.sql` (schema + data), `nian-id-data.sql` (chỉ INSERT, dùng nạp remote) và `manifest.json` kèm SHA-256. D1 còn có Time Travel 7 ngày trên gói Free để khôi phục nhanh; R2 bền vững theo hạ tầng Cloudflare.

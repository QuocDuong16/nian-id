# nian.id

Portfolio song ngữ theo phong cách **Editorial Dossier & Paper Index**, tích hợp Web Audio thủ tục, CMS quản trị riêng và dữ liệu PostgreSQL. File `nian_editorial_dossier_paper_index.html` là tài liệu đối chiếu thiết kế; ứng dụng production không serve hoặc import file này.

## Vì sao stack này

- **Next.js 16 + React 19**: phục vụ metadata/case study render trên server, API routes, GitHub OAuth và server-side CMS trong cùng một deployable app.
- **Bun 1.4.5**: package manager và runtime cho dev, build, migration, seed, test và backup scripts.
- **Drizzle ORM**: schema TypeScript và SQL migration minh bạch, runtime mỏng cho các truy vấn kiểm soát chặt.
- **PostgreSQL 18**, **RustFS S3-compatible storage** (1.0.6) và **Caddy**: đóng gói bằng Docker Compose; Umami analytics được host riêng và app inject script theo dõi (loại trừ `recorder.js` trên `/admin`).

## Chạy local

Yêu cầu Bun 1.4.5+ và Docker Compose.

```bash
cp .env.example .env
docker compose -f infra/compose.dev.yml up -d postgres storage
bun install --frozen-lockfile
bun run db:migrate
bun run db:seed
bun run dev
```

Mở `http://localhost:3000`. CMS ở `/admin`; cần tạo GitHub OAuth app với callback `http://localhost:3000/api/auth/callback/github`, rồi đặt `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` và numeric GitHub user ID trong `ADMIN_GITHUB_IDS` (phân tách bằng dấu phẩy).

## Quality gates

```bash
bun run check
bun run build
bun run test:e2e
docker compose -f infra/compose.dev.yml config --quiet
```

`bun run check` chạy Prettier check, ESLint, TypeScript strict và unit tests. `make quality-check` kiểm tra đầy đủ CI gates (bao gồm cấm `eslint-disable` và `bun audit --prod`). E2E dùng Chromium desktop và Pixel 7 profile.

## Observability

App expose Prometheus RED metrics tại `GET /metrics` trên port 3000:

- `http_requests_total` (counter), `http_request_duration_seconds` (histogram) — labels `method`, `route`, `status`
- `http_requests_in_flight` (gauge, không có label)

`route` là template đã đăng ký (vd `/admin/projects/{id}`), không bao giờ là path thô; path lạ gom về `unmatched`. `method` ngoài bộ `GET/HEAD/POST/PUT/PATCH/DELETE/OPTIONS` gom về `OTHER`. Scrape endpoint và asset `/_next/*` bị loại khỏi RED metrics. Metrics được ghi trong hook access log tại `src/server/request-observability.ts`, nạp từ `src/instrumentation.ts` ở Node runtime; registry dùng chung qua `globalThis`.

Khi chạy Compose production, app chỉ dùng `expose` và Caddy trả 404 cho `/metrics` và mọi subpath ở gateway. Smoke test (`infra/smoke-observability.sh`, hoặc `make -C infra smoke`) xác minh `/metrics` trả 404 qua gateway công khai và 200 trong mạng Docker.

## Kiến trúc

```text
src/
  app/                         Next routes, metadata, API, admin server actions
  db/schema/                   Drizzle source of truth
  db/migrations/               Versioned SQL migrations
  features/
    portfolio/                 Editorial shell, index ledger, essay UI, audio controller
    contact/                   Contact drawer UI với idempotency key
    admin/                     CMS form components và direct S3 uploader
  server/
    repositories/              Localized portfolio reads
    services/                  Contact token, storage adapter, Telegram notify
scripts/                       Backup operations
infra/                         Dev/prod Compose, Caddy, PostgreSQL init
e2e/                           Browser acceptance tests
public/plates/                 Static fallback editorial plates
```

PostgreSQL quản lý profile, bản dịch VI/EN, About và stats, project/case-study sections, skill/technology, social link, playlist, media metadata, contact inbox và data mark mapping.

## Bảo mật và dữ liệu

- Admin dùng GitHub OAuth và **numeric GitHub ID allowlist**; mọi Server Action/API admin đều kiểm tra lại session.
- Contact form dùng Zod validation, signed dwell token, same-origin check, honeypot, spam score, idempotency key, giới hạn 5 lần/15 phút và 20 lần/ngày. IP không được lưu thô; chỉ HMAC hash được giữ.
- Upload cho phép danh sách MIME hẹp, giới hạn 12 MB ảnh / 35 MB audio, presigned URL 10 phút, rồi HEAD + kiểm tra kích thước và magic bytes trước khi asset thành `ready`. SVG không được phép.
- `S3_ENDPOINT` là địa chỉ nội bộ cho app; `S3_BROWSER_ENDPOINT` là HTTPS endpoint mà browser truy cập.
- Với stack RustFS đi kèm, `RUSTFS_ACCESS_KEY` và `RUSTFS_SECRET_KEY` là nguồn credential duy nhất cho cả storage lẫn app.
- Nội dung Markdown không render raw HTML (`skipHtml`). Security headers, `robots.txt`, canonical/hreflang, JSON-LD và sitemap được cấu hình sẵn.

## Production trên một VPS

```bash
cp infra/.env.production.example infra/.env.production
# điền domain, OAuth IDs và toàn bộ secrets; không dùng các giá trị replace-*
docker compose -f infra/compose.prod.yml config --quiet
docker compose -f infra/compose.prod.yml up -d postgres storage
docker compose -f infra/compose.prod.yml run --rm migrate
docker compose -f infra/compose.prod.yml run --rm migrate bun src/db/seed.ts
docker compose -f infra/compose.prod.yml up -d --build app caddy
```

Hoặc dùng `make docker-up` / `make docker-down` ở thư mục gốc.

### Backup

```bash
bun run backup
```

Lệnh tạo PostgreSQL custom dump, tạm dừng RustFS trong thời gian ngắn để lấy snapshot volume nhất quán, khởi động lại storage trong `finally`, rồi ghi manifest SHA-256 vào `backups/<timestamp>`.

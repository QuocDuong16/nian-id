# nian.id

Portfolio song ngữ với trải nghiệm Hệ Mặt Trời 3D bằng Babylon.js, CMS riêng và dữ liệu PostgreSQL. File `nasa_solar_system_babylon.html` được giữ lại như tài liệu đối chiếu; ứng dụng production không serve hoặc import file này.

## Vì sao stack này

- **Next.js 16 + React 19** thay cho Vite: dự án cần server-rendered metadata/case studies, route API, OAuth và server-side CMS. Vite sẽ cho client shell nhẹ hơn nhưng buộc bổ sung một backend riêng; Next gom đúng các nhu cầu này trong một deployable app. Babylon vẫn chỉ được dynamic-import trong client effect nên không chạm SSR/WebGL.
- **Bun 1.4.4** là package manager và runtime cho dev, build, migration, seed, test và maintenance scripts.
- **Drizzle ORM** thay cho Prisma: schema TypeScript và SQL migration minh bạch, runtime mỏng, khớp cách query có kiểm soát của portfolio. Không cần generator/runtime engine riêng cho một CMS quy mô nhỏ.
- **PostgreSQL 18**, **RustFS S3-compatible storage**, và **Caddy** chạy bằng Compose. Umami analytics được host trên server riêng, app chỉ inject tracker của nó. RustFS được pin bản 1.0.6; adapter ứng dụng chỉ dùng S3 API để có thể đổi backend mà không sửa domain/UI.

## Chạy local

Yêu cầu Bun 1.4.4+ và Docker Compose.

```bash
cp .env.example .env
docker compose -f infra/compose.dev.yml up -d postgres storage
bun install --frozen-lockfile
bun run db:migrate
bun run db:seed
bun run ephemeris:sync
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

`bun run check` chạy Prettier check, ESLint, TypeScript strict và unit tests. E2E dùng Chromium desktop và Pixel 7 profile.

## Observability

App expose Prometheus RED metrics tại `GET /metrics` trên port 3000 theo hợp đồng `https://obs.niand.io.vn/docs/application-integration.md`:

- `http_requests_total` (counter), `http_request_duration_seconds` (histogram) — labels `method`, `route`, `status`
- `http_requests_in_flight` (gauge, không có label)

`route` là template đã đăng ký (vd `/admin/projects/{id}`), không bao giờ là path thô; path lạ gom về `unmatched`. `method` ngoài bộ `GET/HEAD/POST/PUT/PATCH/DELETE/OPTIONS` gom về `OTHER`. Scrape endpoint và asset `/_next/*` bị loại khỏi RED metrics. Metrics được ghi trong hook access log hiện có tại `src/server/request-observability.ts`, được load từ `src/instrumentation.ts` chỉ ở Node runtime (giữ build Edge không warning); registry dùng chung giữa instrumentation và route handler qua `globalThis`.

Khi chạy bằng Compose production, agent `nian-obs-agent` scrape container trực tiếp trên Docker network nhờ labels `observability.metrics.*` trong `infra/compose.prod.yml`; app chỉ dùng `expose` (không có `ports` public) và Caddy trả 404 cho `/metrics` và mọi subpath ở gateway nên endpoint không lộ ra ngoài.

Smoke test production (`infra/smoke-observability.sh`, hoặc `make -C infra smoke`) kiểm tra đúng hành vi này khi stack đang chạy: `/metrics`, `/metrics/`, `/metrics/*` qua gateway đều phải trả 404, `/api/health` public vẫn 200, và `GET /metrics` trong Docker network phải trả 200 kèm RED metrics. Hai chế độ: `host` (mặc định, gọi gateway qua host port — dùng cho local `make smoke`) và `network` (test Caddy từ trong compose network bằng container curl tạm, không cần host port — dùng trong CI để tránh collision port trên shared Docker daemon). CI (`.forgejo/workflows/quality.yml`) dựng stack production và chạy smoke test ở network mode trên mỗi PR/push.

## Kiến trúc

```text
src/
  app/                         Next routes, metadata, API, admin server actions
  db/schema/                   Drizzle source of truth
  db/migrations/               Versioned SQL migrations
  features/
    portfolio/                 Public UI and database DTOs
    universe/scene/            Babylon scene lifecycle and interaction controller
    universe/ephemeris/        Horizons parser + Hermite interpolation + fallback
    universe/audio/            Web Audio / media playback
    contact/                   Honest contact-panel UI
    admin/                     CMS form components and direct S3 uploader
  server/
    repositories/              Localized portfolio reads
    services/                  Contact token, storage adapter
scripts/                       Ephemeris sync and backup operations
infra/                         Dev/prod Compose, Caddy, PostgreSQL init
e2e/                           Browser acceptance tests
```

PostgreSQL quản lý profile, bản dịch VI/EN, About và stats, project/case-study sections, skill/technology, social link, playlist, media metadata, contact inbox, project–planet mapping và cache ephemeris. Seed hiện chuyển nội dung demo sang cả hai locale.

## Bảo mật và dữ liệu

- Admin dùng GitHub OAuth và **numeric GitHub ID allowlist**; mọi Server Action/API admin đều kiểm tra lại session.
- Contact form dùng Zod validation, signed dwell token, same-origin check, honeypot, spam score, giới hạn 5 lần/15 phút và 20 lần/ngày. IP không được lưu thô; chỉ HMAC hash được giữ.
- Upload cho phép danh sách MIME hẹp, giới hạn 12 MB ảnh / 35 MB audio, presigned URL 10 phút, rồi HEAD + kiểm tra kích thước và magic bytes trước khi asset thành `ready`. `content-length` không nằm trong chữ ký vì reverse proxy có thể đổi cách truyền body; kích thước thực vẫn được xác minh trước khi publish. SVG không được phép.
- `S3_ENDPOINT` là địa chỉ nội bộ cho app; `S3_BROWSER_ENDPOINT` là HTTPS endpoint mà browser truy cập. Việc tách hai biến tránh phát presigned URL chứa hostname nội bộ của Compose.
- Với stack RustFS đi kèm, `RUSTFS_ACCESS_KEY` và `RUSTFS_SECRET_KEY` là nguồn credential duy nhất cho cả storage lẫn app. Chỉ khai báo `S3_ACCESS_KEY_ID`/`S3_SECRET_ACCESS_KEY` khi dùng nhà cung cấp S3 bên ngoài.
- Nội dung Markdown không render raw HTML. Security headers, `robots.txt`, canonical/hreflang, JSON-LD và sitemap được cấu hình sẵn.

## Ephemeris

Browser không gọi JPL. `bun run ephemeris:sync` gọi Horizons ở server, lưu vector vị trí/vận tốc mỗi giờ trong cửa sổ 15 ngày; scene nội suy cubic Hermite ở thời điểm hiện tại. Nếu cache hết hạn hoặc job lỗi, scene dùng orbital-elements fallback và UI nói rõ `approximate`. Khoảng cách/kích thước được biến đổi theo **presentation scale**, nên vị trí góc/quỹ đạo đến từ dữ liệu thật nhưng scene không phải mô hình đo đạc theo tỉ lệ tuyệt đối.

Production nên chạy hàng ngày:

```bash
docker compose -f infra/compose.prod.yml --profile ops run --rm ephemeris
```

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

Caddy cấp TLS cho app và media. Umami analytics được host riêng (cấu hình ngoài repository); app inject tracker `script.js` trên mọi trang khi cả `UMAMI_SCRIPT_URL` và `UMAMI_WEBSITE_ID` hợp lệ. Recorder `recorder.js` (`UMAMI_RECORDER_URL`) bật replays/heatmaps nhưng chỉ chạy trên trang public — `/admin` không bao giờ được record để tránh lưu email/tin nhắn contact vào replay.

### Backup

```bash
bun run backup
```

Lệnh tạo PostgreSQL custom dump, tạm dừng RustFS trong thời gian ngắn để lấy snapshot volume nhất quán, khởi động lại storage trong `finally`, rồi ghi manifest SHA-256 vào `backups/<timestamp>`. Hãy đồng bộ thư mục này sang máy/object store khác và diễn tập restore định kỳ. Restore database bằng `pg_restore`; chỉ restore volume storage khi Compose đã dừng và luôn kiểm tra checksum trong manifest trước.

## Migration từ HTML demo

1. Visual language, camera/picking, orbit/galaxy modes, audio player, About và contact interaction đã được chuyển thành module.
2. Text/project/track/social/mapping được đưa vào seed và sau đó quản lý trong CMS.
3. Inline CSS/JS, fake chatbot, hard-coded content và browser-side astronomy fetch không nằm trong runtime mới.
4. Giữ file HTML gốc làm visual regression reference cho đến khi production sign-off; sau đó có thể chuyển vào artifact archive ngoài repository.

## Rủi ro còn mang tính vận hành

- Nâng cấp RustFS cần test upgrade/restore trước; adapter chỉ dùng S3 API nên có thể thay bằng backend S3-compatible khác qua cùng biến môi trường.
- OAuth callback, DNS/TLS, Umami website ID và lịch cron là cấu hình ngoài repository.
- JPL Horizons có thể gián đoạn hoặc áp dụng giới hạn; scene có fallback và job cũ không bị xóa khi lần sync mới thất bại.

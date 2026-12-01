import { eq, inArray } from "drizzle-orm";
import {
  aboutPages,
  aboutStats,
  aboutTranslations,
  capabilities,
  capabilityTranslations,
  profileTranslations,
  profiles,
  projectCapabilities,
  projectPlanetMappings,
  projectSectionTranslations,
  projectSections,
  projects,
  projectTranslations,
  socialLinks,
  tracks,
  type BodyKey,
} from "@/db/schema";
import { db, postgresClient } from "@/server/db/client";
import { log } from "@/server/log";

const PROFILE_ID = "00000000-0000-4000-8000-000000000001";
const ABOUT_ID = "00000000-0000-4000-8000-000000000002";

const LEGACY_SEEDED_PROJECT_SLUGS = ["vong", "signal-room", "quiet-hours"] as const;
const LEGACY_SEEDED_TRACK_SLUGS = [
  "midnight-orbit",
  "blue-hour-signals",
  "rain-on-europa",
] as const;

const capabilitySeed = [
  ["product-strategy", "skill", "Product strategy", "Chiến lược sản phẩm"],
  ["ui-systems", "skill", "UI systems", "Hệ thống giao diện"],
  ["frontend", "technology", "Frontend", "Frontend"],
  ["self-hosted", "technology", "Self-hosted", "Self-hosted"],
  ["creative-code", "skill", "Creative code", "Lập trình sáng tạo"],
  ["prototyping", "skill", "Prototyping", "Tạo mẫu"],
  ["backend", "technology", "Backend", "Backend"],
] as const;

const projectCapabilitySlugs: Record<string, readonly string[]> = {
  thofleur: ["product-strategy", "frontend", "backend", "self-hosted"],
  "nian-home": ["product-strategy", "frontend", "backend", "self-hosted"],
  "nian-id": ["creative-code", "ui-systems", "frontend", "self-hosted"],
};

const projectSeed = [
  {
    id: "10000000-0000-4000-8000-000000000006",
    sectionBase: 6,
    extraBase: 150,
    slug: "thofleur",
    year: "2026",
    bodyKey: "sun" as BodyKey,
    liveUrl: "https://www.thofleur.com",
    repositoryUrl: "https://github.com/CoyoteN/thofleur",
    vi: {
      title: "Thơ Fleur",
      shortSummary: "Nền tảng thương mại điện tử và vận hành cho cửa hàng hoa tươi",
      category: "Sản phẩm · Thương mại điện tử",
      description:
        "Website bán hàng, bảng điều hành nội bộ và hạ tầng tự lưu trữ đang vận hành thực tế cho cửa hàng hoa tươi Thơ Fleur tại TP.HCM.",
      highlight:
        "Tách gọn storefront khách hàng, trang quản trị vận hành và backend phân quyền ABAC bằng OPA trên cùng một cụm Docker tự chủ.",
      role: "Full-stack / Infrastructure",
      focus: "Commerce & operations",
      statusLabel: "Đang vận hành",
      orbitLabel: "Bản in I",
    },
    en: {
      title: "Thơ Fleur",
      shortSummary: "E-commerce storefront and operations stack for a fresh flower shop",
      category: "Product · E-commerce",
      description:
        "Production storefront, admin operations console, and self-hosted backend stack running daily for Thơ Fleur in Ho Chi Minh City.",
      highlight:
        "Separated customer storefront, operations dashboard, and an OPA-backed ABAC backend into one self-hosted Docker stack.",
      role: "Full-stack / Infrastructure",
      focus: "Commerce & operations",
      statusLabel: "In production",
      orbitLabel: "Plate I",
    },
    context: {
      vi: "Thơ Fleur (thofleur.com) là cửa hàng hoa tươi tại quận Phú Nhuận, TP.HCM, phục vụ giao nhanh trong 2–4 giờ. Thay vì dùng nền tảng bán hàng đóng gói sẵn khó tùy biến theo quy trình giao nhận và quản lý biến thể hoa theo mùa, hệ thống được xây riêng để kết nối trực tiếp website đặt hàng, bảng điều hành nội bộ và kho xử lý đơn.\n\nToàn bộ hệ thống đang chạy ổn định trong vận hành thực tế hằng ngày: khách xem sản phẩm theo bộ sưu tập, đặt đơn hoặc liên hệ qua Zalo và Messenger, còn đội vận hành theo dõi tồn kho, giá bán, bài viết SEO và phân quyền nhân viên trên cùng một luồng dữ liệu.",
      en: "Thơ Fleur (thofleur.com) is a fresh flower shop in Phú Nhuận, Ho Chi Minh City offering 2–4 hour local delivery. Instead of fitting seasonal bouquets, variant pricing rules, and local delivery workflows into a closed SaaS storefront, the stack was built specifically around the shop's public storefront, internal operations panel, and fulfillment pipeline.\n\nThe full system runs steadily in daily production: customers browse collections, place orders, or reach the shop via Zalo and Messenger, while staff manage inventory, pricing rules, local SEO pages, and role policies from one shared data flow.",
    },
    sections: [
      {
        vi: {
          heading: "Ba ứng dụng dưới một kho điều phối",
          bodyMarkdown:
            "Kho điều phối gốc gắn ba submodule độc lập: `thofleur-web` (Next.js) phục vụ khách hàng với dữ liệu có cấu trúc `Florist`, sitemap tách riêng cho danh mục, sản phẩm và bài viết, cùng luồng chuyển hướng và kênh liên hệ Zalo/Messenger; `thofleur-dashboard` (Next.js và Radix UI) là bảng quản trị dùng Auth.js, MFA, nhật ký kiểm toán, thuộc tính và biến thể sản phẩm, quy tắc giá, nhiều kho hàng, tồn kho, đơn hàng, bản ghi chuyển hướng và đoạn mã SEO.\n\nPhía sau là `thofleur-backend` gồm dịch vụ NestJS và `job-worker` viết bằng Go, lưu trữ trên PostgreSQL qua Prisma với khóa chính UUIDv7, dùng Redis cho phiên và cache, đồng thời đánh giá phân quyền thuộc tính (ABAC) bằng Open Policy Agent viết trên ngôn ngữ Rego.",
        },
        en: {
          heading: "Three applications under one parent repository",
          bodyMarkdown:
            "The parent repository coordinates three dedicated submodules: `thofleur-web` (Next.js) serves the customer storefront with structured `Florist` schema markup, split sitemaps for categories, products, and editorial posts, redirects, and direct Zalo/Messenger entry points; `thofleur-dashboard` (Next.js and Radix UI) provides the internal console with Auth.js, MFA, audit logs, product attributes and variants, pricing rules, multi-warehouse stock, orders, redirects, and SEO snippets.\n\nBeneath both sits `thofleur-backend`: a NestJS service paired with a Go `job-worker`, PostgreSQL via Prisma with UUIDv7 primary keys, Redis for sessions and policy caching, and Attribute-Based Access Control (ABAC) policies evaluated in Rego via Open Policy Agent.",
        },
      },
      {
        vi: {
          heading: "Hạ tầng tự lưu trữ và phát hành ổn định",
          bodyMarkdown:
            "Hệ thống Docker tách riêng tầng hạ tầng (`docker-compose.infra.yml`) và tầng ứng dụng (`docker-compose.app.yml`), dùng lưu trữ đối tượng RustFS tương thích S3, dịch vụ xử lý ảnh tức thì `imgproxy`, và định tuyến công khai qua Cloudflared Tunnel tới từng dịch vụ riêng biệt.\n\nPhiên bản Node.js, pnpm và Go được khóa chặt bằng `mise` (`mise.toml` và `mise.lock`) đồng bộ từ máy phát triển đến Dockerfile và CI; bản phát hành gắn tag `v*` trên GitHub Actions tự build image đẩy lên GHCR, đi kèm bộ script triển khai, kiểm tra trạng thái và hoàn tác rõ ràng.",
        },
        en: {
          heading: "Self-hosted delivery built to stay up",
          bodyMarkdown:
            "Deployment separates the infrastructure layer (`docker-compose.infra.yml`) from the application layer (`docker-compose.app.yml`), pairing S3-compatible RustFS object storage with on-the-fly `imgproxy` image processing and direct Cloudflared Tunnel routes for the API, storefront, admin dashboard, and media endpoints.\n\nNode.js, pnpm, and Go versions are pinned through `mise` (`mise.toml` and `mise.lock`) across local machines, Dockerfiles, and CI; `v*` tag releases build and push container images to GHCR via GitHub Actions alongside scripted deploy, health, and rollback operations.",
        },
      },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000001",
    sectionBase: 1,
    extraBase: 100,
    slug: "nian-home",
    year: "2026",
    bodyKey: "earth" as BodyKey,
    liveUrl: null,
    repositoryUrl: "https://github.com/QuocDuong16/nian-home",
    vi: {
      title: "NianHome",
      shortSummary: "Hệ quản lý tài chính, việc nhà và bếp tự lưu trữ cho một gia đình",
      category: "Sản phẩm · Hệ thống tự lưu trữ",
      description:
        "Ứng dụng web tự lưu trữ gộp tài chính cá nhân, quỹ gia đình, việc nhà và tồn kho bếp — đang dùng thực tế ở bản beta.",
      highlight:
        "Tách bạch phạm vi cá nhân và gia đình ngay ở lớp dữ liệu, đối soát số dư bằng giao dịch điều chỉnh thay vì sửa số trực tiếp.",
      role: "Product / Full-stack",
      focus: "System design",
      statusLabel: "Bản beta",
      orbitLabel: "Bản in II",
    },
    en: {
      title: "NianHome",
      shortSummary: "Self-hosted finance, home, and kitchen system for one household",
      category: "Product · Self-hosted OS",
      description:
        "A private self-hosted web app combining personal finance, shared household funds, home routines, and kitchen inventory — currently in personal beta.",
      highlight:
        "Enforces personal-versus-family boundaries at the data layer and reconciles real account balances through explicit adjustment entries.",
      role: "Product / Full-stack",
      focus: "System design",
      statusLabel: "Beta",
      orbitLabel: "Plate II",
    },
    context: {
      vi: "NianHome được xây dựng cho đúng một gia đình tại Việt Nam (chỉ dùng đơn vị VND, múi giờ `Asia/Ho_Chi_Minh`), xoay quanh thói quen hằng ngày: “Rõ tiền hôm nay, nhẹ việc trong nhà.” Hệ thống không kết nối ngân hàng và không hướng tới mô hình SaaS nhiều tổ chức — toàn bộ xoay quanh việc ghi nhanh một khoản chi trên điện thoại, đối soát lại số dư thực tế trong vài giây và biết hôm nay trong nhà cần làm hoặc mua gì.\n\nDự án hiện được đưa vào sử dụng cá nhân thực tế ở bản beta trên trình duyệt điện thoại và máy tính (`apps/web`). Ứng dụng di động Flutter (`apps/mobile`) đang tạm dừng phát triển để dồn lực ổn định phiên bản web trước.",
      en: "NianHome is a private home-server system built for a single Vietnamese household (VND-only, `Asia/Ho_Chi_Minh`), centered on the daily loop rather than SaaS multi-tenancy or live bank feeds: recording an expense in seconds on a phone, reconciling against the real cash or bank balance, and seeing what home chores or kitchen items need attention today.\n\nThe web application (`apps/web`) is actively used in personal beta on both mobile and desktop browsers, while the Flutter client (`apps/mobile`) is deliberately paused until the web product settles.",
    },
    sections: [
      {
        vi: {
          heading: "Ba phân hệ và ranh giới cá nhân – gia đình",
          bodyMarkdown:
            "Phân hệ Tài chính cá nhân quản lý ví tiền mặt, tài khoản ngân hàng, thẻ tín dụng, danh mục thu chi, ngân sách tháng, mục tiêu tiết kiệm, công nợ, hóa đơn đính kèm và quy tắc giao dịch định kỳ chỉ ghi sổ khi có xác nhận. Khi số thực tế lệch sổ, hệ thống tạo giao dịch kiểm kê hoặc điều chỉnh theo nguyên tắc chỉ ghi thêm, không sửa đè số dư cũ.\n\nPhạm vi Gia đình xác thực qua header `X-Family-ID` trên từng yêu cầu với các vai trò Chủ nhà, Quản lý và Thành viên, lời mời một lần hết hạn sau 72 giờ, quỹ chung và hoàn ứng theo người chi thực tế. Phân hệ Nhà cửa và Nian Kitchen gắn trực tiếp với tài chính: lịch việc nhà, tài sản – bảo hành, tồn kho thực phẩm theo lô FEFO, danh sách đi chợ liên kết nguyên tử với giao dịch chi tiêu, và trợ lý AI giới hạn hạn mức chỉ tạo bản nháp chờ người dùng xác nhận.",
        },
        en: {
          heading: "Three modules with explicit personal and family scopes",
          bodyMarkdown:
            "Personal Finance covers cash, bank, spending, and credit accounts, monthly category budgets, confirmation-gated recurring entries, savings goals, debts, receipt attachments, and append-only balance checks where discrepancies become explicit adjustment transactions instead of silent overwrites.\n\nFamily scope is selected via `X-Family-ID` and re-verified on every request, supporting Chủ nhà, Quản lý, and Thành viên roles, 72-hour single-use invites, shared funds, and partial reimbursements. Home and Nian Kitchen link directly into the same ledger: due tasks, routines, warranties, FEFO batch pantry inventory, shopping lists committed atomically to Finance, and an optional quota-limited AI helper that only prepares drafts for human confirmation.",
        },
      },
      {
        vi: {
          heading: "Kiến trúc gọn cho vận hành cá nhân",
          bodyMarkdown:
            "Backend viết bằng Go (`net/http` thuần theo mô hình modular monolith), truy vấn dữ liệu an toàn kiểu qua `sqlc` và quản lý schema bằng `golang-migrate`; frontend dùng Next.js App Router (`shadcn/ui` và Tailwind CSS) tiêu thụ type sinh tự động từ hợp đồng OpenAPI `/api/v1`.\n\nDữ liệu chạy trên PostgreSQL và lưu trữ tệp RustFS (tương thích S3) phía sau Nginx trên máy chủ cá nhân. Hệ thống có sẵn công cụ kiểm tra, sửa dữ liệu quản trị và sao lưu – khôi phục kiểm chứng checksum để người tự vận hành làm chủ hoàn toàn dữ liệu gia đình.",
        },
        en: {
          heading: "Modular monolith built for personal ownership",
          bodyMarkdown:
            "The backend is a Go `net/http` modular monolith using `sqlc` for type-safe PostgreSQL queries and `golang-migrate` for schema changes; the Next.js App Router frontend (`shadcn/ui` and Tailwind CSS) consumes generated TypeScript types from the `/api/v1` OpenAPI contract.\n\nRunning behind Nginx on a home server with PostgreSQL and S3-compatible RustFS object storage, the instance includes built-in admin data checks, repair routines, and checksum-verified backup and restore commands.",
        },
      },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    sectionBase: 3,
    extraBase: 120,
    slug: "nian-id",
    year: "2026",
    bodyKey: "mars" as BodyKey,
    liveUrl: null,
    repositoryUrl: "https://github.com/QuocDuong16/nian-id",
    vi: {
      title: "Nian ID",
      shortSummary: "Portfolio song ngữ và CMS tự lưu trữ theo bố cục mục lục in",
      category: "Danh tính số · Lập trình sáng tạo",
      description:
        "Chính trang web bạn đang xem — hồ sơ cá nhân song ngữ Việt – Anh đi kèm trang quản trị /admin, dữ liệu PostgreSQL và tải ảnh S3.",
      highlight:
        "Loại bỏ WebGL để trang mở tức thì trên di động, xem trước bản in bằng CSS :has() thuần và quản trị trọn bộ nội dung qua /admin.",
      role: "Creative developer",
      focus: "Editorial & CMS",
      statusLabel: "Trang hiện tại",
      orbitLabel: "Bản in III",
    },
    en: {
      title: "Nian ID",
      shortSummary: "Bilingual portfolio and self-hosted CMS set as a print index",
      category: "Digital identity · Creative code",
      description:
        "The site you are reading — a bilingual Vietnamese and English portfolio paired with a self-hosted /admin CMS on PostgreSQL and S3 storage.",
      highlight:
        "Replaced 3D WebGL with pure-CSS :has() plate previews for instant mobile loads and a self-hosted /admin editorial CMS.",
      role: "Creative developer",
      focus: "Editorial & CMS",
      statusLabel: "This site",
      orbitLabel: "Plate III",
    },
    context: {
      vi: "Nian ID chính là ứng dụng đang chạy ở đây — không chỉ là trang giới thiệu tĩnh mà là một hồ sơ biên tập song ngữ đi kèm hệ thống quản trị nội dung tự lưu trữ. Thay vì dải cuộn ảnh rời rạc, trang chủ tổ chức các dự án thành một bảng mục lục nối thẳng sang từng bài viết chi tiết.\n\nTiếng Việt và tiếng Anh tồn tại ngang hàng trong cùng cấu trúc bảng dịch PostgreSQL, đi cùng bộ nhớ đệm, chỉ số vận hành và quy trình xuất bản khép kín mà không phụ thuộc dịch vụ CMS bên ngoài.",
      en: "Nian ID is the application running right here — not a static landing page, but a bilingual editorial portfolio backed by its own self-hosted CMS. Rather than hiding reasoning behind a screenshot grid, the home page works like a print ledger opening into structured case studies.\n\nVietnamese and English live side by side in PostgreSQL translation tables, giving both editions equal depth from metadata and index labels to full Markdown essays.",
    },
    sections: [
      {
        vi: {
          heading: "Bố cục ấn phẩm in, không gánh nặng GPU",
          bodyMarkdown:
            "Sau khi bỏ cảnh dựng 3D WebGL để giữ thời gian mở trang nhanh và mát máy trên điện thoại, giao diện được dựng trên nền giấy ấm `#f1ece3`, mực `#17140f`, đường kẻ 1px và cặp chữ Newsreader + Be Vietnam Pro. Trên desktop, bảng mục lục đổi bản in xem trước bằng bộ chọn CSS `:has()` theo vị trí dòng mà không cần JavaScript bắt sự kiện hover.\n\nCác hộp thoại Hồ sơ và Liên hệ dùng chung `useDialog` để khóa focus, đóng bằng phím Escape và khôi phục vị trí con trỏ; thanh tiêu đề tích hợp sẵn bộ chuyển ngôn ngữ giữ nguyên đường dẫn và trình phát âm thanh Web Audio để tự thêm nhạc từ trang quản trị.",
        },
        en: {
          heading: "Print-edition front end with zero WebGL",
          bodyMarkdown:
            "Built after removing 3D WebGL overhead so pages open immediately on mobile, the interface rests on warm bone paper `#f1ece3`, deep ink `#17140f`, 1px hairline rules, and Newsreader paired with Be Vietnam Pro. On desktop, the index ledger swaps preview plates using positional CSS `:has()` rules without JavaScript hover listeners.\n\nThe About modal and Contact drawer share a single `useDialog` focus-trap and Escape controller with `44×44px` audited touch targets, while the masthead houses a route-preserving `VI / EN` switcher and a Web Audio player ready for tracks published in `/admin`.",
        },
      },
      {
        vi: {
          heading: "CMS tự lưu trữ và lớp vận hành phía sau",
          bodyMarkdown:
            "Khu vực `/admin` dùng Next.js Server Actions xác thực qua GitHub OAuth kết hợp danh sách GitHub ID số cố định, kiểm tra lại quyền trên từng hành động và API route. Tệp ảnh hoặc âm thanh được tải trực tiếp lên kho lưu trữ tương thích S3 theo từng bước cấp URL ký sẵn, kiểm tra byte thực tế của tệp (chặn SVG) trước khi chuyển sang trạng thái sẵn sàng.\n\nBiểu mẫu liên hệ công khai dùng mã token ký HMAC, cơ chế chống gửi trùng bằng idempotency key, chấm điểm spam, giới hạn tần suất bằng mã băm IP (không lưu IP thô), thông báo Telegram tùy chọn, nhật ký có `requestId` và số liệu Prometheus.",
        },
        en: {
          heading: "Self-hosted CMS and operational safeguards",
          bodyMarkdown:
            "The `/admin` workbench uses Next.js Server Actions protected by GitHub OAuth plus a numeric GitHub ID allowlist verified independently on every action and API handler. Media uploads follow a staged presigned S3 protocol with server-side real-byte validation (blocking SVG) before marking assets ready.\n\nPublic contact submissions enforce signed HMAC form tokens, UUID idempotency keys, spam scoring, hashed-IP rate limits (never storing raw client IPs), optional Telegram notifications, request-ID structured logging, and Prometheus metrics.",
        },
      },
    ],
  },
] as const;

await db.transaction(async (tx) => {
  await tx.delete(projects).where(inArray(projects.slug, [...LEGACY_SEEDED_PROJECT_SLUGS]));
  await tx.delete(tracks).where(inArray(tracks.slug, [...LEGACY_SEEDED_TRACK_SLUGS]));
  await tx.delete(projectPlanetMappings).where(
    inArray(
      projectPlanetMappings.projectId,
      projectSeed.map((project) => project.id),
    ),
  );

  await tx
    .insert(profiles)
    .values({
      id: PROFILE_ID,
      email: "hello@nian.id",
      location: "Vietnam",
      timezone: "UTC+7",
      acceptingWork: true,
    })
    .onConflictDoUpdate({
      target: profiles.id,
      set: {
        email: "hello@nian.id",
        location: "Vietnam",
        timezone: "UTC+7",
        acceptingWork: true,
        updatedAt: new Date(),
      },
    });

  for (const translation of [
    {
      profileId: PROFILE_ID,
      locale: "vi" as const,
      displayName: "Nian Nguyen",
      professionalTitle: "Creative technologist",
      availabilityLabel: "Đang nhận hợp tác sản phẩm & thiết kế",
      heroEyebrow: "№ 04 · BẢN GIẤY 2026",
      heroTitle: "Ý tưởng, hệ thống & những chi tiết nhỏ",
      heroAccent: "trên trang giấy mộc.",
      heroIntro:
        "Mình thiết kế giao diện và lập trình sản phẩm web, hệ thống thiết kế cùng công cụ tự vận hành — song ngữ Việt và Anh.",
      seoTitle: "Nian — Hồ sơ biên tập & Mục lục dự án",
      seoDescription:
        "Portfolio của Nian Nguyen — hồ sơ sản phẩm số, hệ thống thiết kế và lập trình sáng tạo bằng song ngữ Việt – Anh.",
    },
    {
      profileId: PROFILE_ID,
      locale: "en" as const,
      displayName: "Nian Nguyen",
      professionalTitle: "Creative technologist",
      availabilityLabel: "Open to product & engineering work",
      heroEyebrow: "№ 04 · PAPER EDITION 2026",
      heroTitle: "Ideas, systems & tiny details",
      heroAccent: "set on bone paper.",
      heroIntro:
        "I design interfaces and build full-stack web products, design systems, and self-hosted tools in Vietnamese and English.",
      seoTitle: "Nian — Editorial Dossier & Paper Index",
      seoDescription:
        "Portfolio of Nian Nguyen — case studies on digital products, design systems, and creative coding.",
    },
  ]) {
    await tx
      .insert(profileTranslations)
      .values(translation)
      .onConflictDoUpdate({
        target: [profileTranslations.profileId, profileTranslations.locale],
        set: {
          displayName: translation.displayName,
          professionalTitle: translation.professionalTitle,
          availabilityLabel: translation.availabilityLabel,
          heroEyebrow: translation.heroEyebrow,
          heroTitle: translation.heroTitle,
          heroAccent: translation.heroAccent,
          heroIntro: translation.heroIntro,
          seoTitle: translation.seoTitle,
          seoDescription: translation.seoDescription,
        },
      });
  }

  await tx
    .insert(aboutPages)
    .values({ id: ABOUT_ID, profileId: PROFILE_ID })
    .onConflictDoUpdate({
      target: aboutPages.id,
      set: { profileId: PROFILE_ID, updatedAt: new Date() },
    });

  for (const translation of [
    {
      aboutPageId: ABOUT_ID,
      locale: "vi" as const,
      eyebrow: "Sản phẩm, giao diện & kỹ thuật web",
      heading: "Về Nian",
      lead: "Mình thiết kế và lập trình trọn vẹn từ cấu trúc dữ liệu đến giao diện hoàn thiện.",
      bodyMarkdown:
        "Công việc của mình trải dài từ **kiến trúc sản phẩm**, **hệ thống giao diện** đến **lập trình web trọn gói**. Mình ưu tiên hạ tầng gọn nhẹ, tự chủ dữ liệu và hiệu năng thực tế trên mọi màn hình.",
      quote:
        "Giao diện tốt không cần phô diễn kỹ thuật; nó giúp người dùng đọc và làm việc ngay lập tức.",
    },
    {
      aboutPageId: ABOUT_ID,
      locale: "en" as const,
      eyebrow: "Product, design & web engineering",
      heading: "About Nian",
      lead: "I take products from data model and interface architecture through to production code.",
      bodyMarkdown:
        "My work spans **product architecture**, **UI systems**, and **full-stack web engineering**. I prefer lean, self-hosted setups where data models, typography, and browser performance reinforce each other.",
      quote:
        "Good software respects the reader's time: fast to load, clear to read, and free of ornament.",
    },
  ]) {
    await tx
      .insert(aboutTranslations)
      .values(translation)
      .onConflictDoUpdate({
        target: [aboutTranslations.aboutPageId, aboutTranslations.locale],
        set: {
          eyebrow: translation.eyebrow,
          heading: translation.heading,
          lead: translation.lead,
          bodyMarkdown: translation.bodyMarkdown,
          quote: translation.quote,
        },
      });
  }

  for (const stat of [
    {
      id: "20000000-0000-4000-8000-000000000001",
      aboutPageId: ABOUT_ID,
      value: "03",
      labelVi: "Hồ sơ đã xuất bản",
      labelEn: "Published dossiers",
      sortOrder: 1,
    },
    {
      id: "20000000-0000-4000-8000-000000000002",
      aboutPageId: ABOUT_ID,
      value: "VI / EN",
      labelVi: "Phiên bản song ngữ",
      labelEn: "Bilingual editions",
      sortOrder: 2,
    },
  ]) {
    await tx
      .insert(aboutStats)
      .values(stat)
      .onConflictDoUpdate({
        target: aboutStats.id,
        set: {
          aboutPageId: stat.aboutPageId,
          value: stat.value,
          labelVi: stat.labelVi,
          labelEn: stat.labelEn,
          sortOrder: stat.sortOrder,
        },
      });
  }

  for (const [index, [slug, kind, nameEn, nameVi]] of capabilitySeed.entries()) {
    const id = `30000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`;
    await tx
      .insert(capabilities)
      .values({ id, slug, kind, sortOrder: index, published: true })
      .onConflictDoUpdate({
        target: capabilities.id,
        set: {
          slug,
          kind,
          sortOrder: index,
          published: true,
          updatedAt: new Date(),
        },
      });
    for (const [locale, name] of [
      ["vi", nameVi],
      ["en", nameEn],
    ] as const) {
      await tx
        .insert(capabilityTranslations)
        .values({ capabilityId: id, locale, name })
        .onConflictDoUpdate({
          target: [capabilityTranslations.capabilityId, capabilityTranslations.locale],
          set: { name },
        });
    }
  }

  for (const [index, project] of projectSeed.entries()) {
    await tx
      .insert(projects)
      .values({
        id: project.id,
        slug: project.slug,
        status: "published",
        year: project.year,
        sortOrder: index + 1,
        featured: true,
        liveUrl: project.liveUrl,
        repositoryUrl: project.repositoryUrl,
        publishedAt: new Date("2026-01-01T00:00:00.000Z"),
      })
      .onConflictDoUpdate({
        target: projects.id,
        set: {
          slug: project.slug,
          status: "published",
          year: project.year,
          sortOrder: index + 1,
          featured: true,
          liveUrl: project.liveUrl,
          repositoryUrl: project.repositoryUrl,
          updatedAt: new Date(),
        },
      });
    // This seed is the canonical copy for the 3 core projects; re-running it
    // refreshes seeded copy while preserving CMS media and custom projects.
    for (const locale of ["vi", "en"] as const) {
      const translation = {
        ...project[locale],
        seoTitle: `${project[locale].title} — Nian`,
        seoDescription: project[locale].description,
      };
      await tx
        .insert(projectTranslations)
        .values({ projectId: project.id, locale, ...translation })
        .onConflictDoUpdate({
          target: [projectTranslations.projectId, projectTranslations.locale],
          set: translation,
        });
    }
    await tx
      .insert(projectPlanetMappings)
      .values({ projectId: project.id, bodyKey: project.bodyKey, sortOrder: index + 1 });

    const sectionId = `40000000-0000-4000-8000-${String(project.sectionBase).padStart(12, "0")}`;
    await tx
      .insert(projectSections)
      .values({ id: sectionId, projectId: project.id, kind: "text", sortOrder: 1 })
      .onConflictDoNothing();
    for (const locale of ["vi", "en"] as const) {
      const heading = locale === "vi" ? "Bối cảnh" : "Context";
      const bodyMarkdown = project.context[locale];
      await tx
        .insert(projectSectionTranslations)
        .values({ sectionId, locale, heading, bodyMarkdown })
        .onConflictDoUpdate({
          target: [projectSectionTranslations.sectionId, projectSectionTranslations.locale],
          set: { heading, bodyMarkdown },
        });
    }

    for (const [sectionOrder, section] of project.sections.entries()) {
      const extraId = `40000000-0000-4000-8000-${String(project.extraBase + sectionOrder).padStart(12, "0")}`;
      await tx
        .insert(projectSections)
        .values({ id: extraId, projectId: project.id, kind: "text", sortOrder: sectionOrder + 2 })
        .onConflictDoNothing();
      for (const locale of ["vi", "en"] as const) {
        await tx
          .insert(projectSectionTranslations)
          .values({
            sectionId: extraId,
            locale,
            heading: section[locale].heading,
            bodyMarkdown: section[locale].bodyMarkdown,
          })
          .onConflictDoUpdate({
            target: [projectSectionTranslations.sectionId, projectSectionTranslations.locale],
            set: { heading: section[locale].heading, bodyMarkdown: section[locale].bodyMarkdown },
          });
      }
    }
  }

  const capabilityIdBySlug = new Map<string, string>(
    capabilitySeed.map(([slug], index) => [
      slug,
      `30000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
    ]),
  );
  for (const project of projectSeed) {
    await tx.delete(projectCapabilities).where(eq(projectCapabilities.projectId, project.id));
    const capabilityIds = (projectCapabilitySlugs[project.slug] ?? [])
      .map((slug) => capabilityIdBySlug.get(slug))
      .filter((id): id is string => Boolean(id));
    if (capabilityIds.length > 0) {
      await tx
        .insert(projectCapabilities)
        .values(capabilityIds.map((capabilityId) => ({ projectId: project.id, capabilityId })));
    }
  }

  await tx
    .insert(socialLinks)
    .values([
      {
        id: "50000000-0000-4000-8000-000000000001",
        platform: "github",
        label: "GitHub",
        url: "https://github.com/niand",
        iconKey: "arrow",
        sortOrder: 1,
      },
      {
        id: "50000000-0000-4000-8000-000000000002",
        platform: "email",
        label: "Email",
        url: "mailto:hello@nian.id",
        iconKey: "arrow",
        sortOrder: 2,
      },
    ])
    .onConflictDoNothing();
});

await postgresClient.end();
log.info("seeded bilingual portfolio content");

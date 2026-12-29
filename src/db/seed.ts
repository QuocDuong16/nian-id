import { Database } from "bun:sqlite";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { eq, inArray } from "drizzle-orm";
import * as schema from "@/db/schema";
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
import { log } from "@/server/log";

// Seeds the local D1 database managed by cf/Vite in `.cloudflare/state`
// directly through bun:sqlite. Apply remote seeds from the exported SQL
// (scripts/backup.ts) or run the same inserts against the remote D1.
function localD1Path() {
  const dir = resolve(import.meta.dir, "../../.cloudflare/state/v3/d1/miniflare-D1DatabaseObject");
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".sqlite"))) {
    const candidate = new Database(resolve(dir, file));
    const hasSchema = candidate
      .query("select name from sqlite_master where type = 'table' and name = 'projects'")
      .get();
    candidate.close();
    if (hasSchema) return resolve(dir, file);
  }
  throw new Error("No migrated local D1 database found. Run `bun run db:migrate:local` first.");
}

const sqlite = new Database(localD1Path());
const db = drizzle(sqlite, { schema });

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
  ["frontend", "technology", "Frontend", "Lập trình giao diện"],
  ["self-hosted", "technology", "Self-hosted", "Hạ tầng tự lưu trữ"],
  ["creative-code", "skill", "Creative code", "Lập trình sáng tạo"],
  ["prototyping", "skill", "Prototyping", "Tạo mẫu"],
  ["backend", "technology", "Backend", "Phát triển backend"],
] as const;

const projectCapabilitySlugs: Record<string, readonly string[]> = {
  thofleur: ["product-strategy", "frontend", "backend", "self-hosted"],
  "nian-home": ["product-strategy", "frontend", "backend", "self-hosted"],
  "nian-id": ["creative-code", "ui-systems", "frontend", "self-hosted"],
  kestrel: ["product-strategy", "ui-systems", "frontend", "backend"],
  anve: ["product-strategy", "ui-systems", "backend", "self-hosted"],
  niandio: ["ui-systems", "frontend", "prototyping"],
};

const projectSeed = [
  {
    id: "10000000-0000-4000-8000-000000000006",
    sectionBase: 6,
    extraBase: 150,
    slug: "thofleur",
    year: "2026",
    bodyKey: "sun" as BodyKey,
    liveUrl: "https://thofleur.com",
    repositoryUrl: null,
    vi: {
      title: "Thơ Fleur",
      shortSummary: "Website bán hoa tươi, bảng điều hành và hạ tầng tự lưu trữ cho Thơ Fleur",
      category: "Sản phẩm · Thương mại điện tử",
      description:
        "Website bán hàng, bảng điều hành nội bộ và hạ tầng tự lưu trữ đang vận hành thực tế cho cửa hàng hoa tươi Thơ Fleur tại TP.HCM.",
      highlight:
        "Tách gọn website khách hàng, bảng quản trị vận hành và backend phân quyền theo thuộc tính trên cùng một cụm máy chủ tự chủ.",
      role: "Full-stack & Hạ tầng",
      focus: "Thương mại điện tử & vận hành",
      statusLabel: "Đang vận hành",
      orbitLabel: "Bản in I",
    },
    en: {
      title: "Thơ Fleur",
      shortSummary:
        "Storefront, operations dashboard, and self-hosted stack for a fresh flower shop",
      category: "Product · E-commerce",
      description:
        "Production storefront, admin operations console, and self-hosted backend stack running daily for Thơ Fleur in Ho Chi Minh City.",
      highlight:
        "Separated the customer storefront, operations dashboard, and attribute-based access backend into one self-hosted stack.",
      role: "Full-stack & Infrastructure",
      focus: "Commerce & operations",
      statusLabel: "In production",
      orbitLabel: "Plate I",
    },
    context: {
      vi: "Thơ Fleur — hoạt động tại [thofleur.com](https://thofleur.com) — là cửa hàng hoa tươi tại quận Phú Nhuận, TP.HCM, phục vụ giao nhanh trong 2–4 giờ. Thay vì dùng nền tảng bán hàng đóng gói sẵn khó tùy biến theo quy trình giao nhận và quản lý biến thể hoa theo mùa, hệ thống được xây riêng để kết nối trực tiếp website đặt hàng, bảng điều hành nội bộ và kho xử lý đơn.\n\nToàn bộ hệ thống đang chạy ổn định trong vận hành thực tế hằng ngày: khách xem sản phẩm theo bộ sưu tập, đặt đơn hoặc liên hệ qua Zalo và Messenger, còn đội vận hành theo dõi tồn kho, giá bán, bài viết SEO và phân quyền nhân viên trên cùng một luồng dữ liệu.",
      en: "Thơ Fleur — live at [thofleur.com](https://thofleur.com) — is a fresh flower shop in Phú Nhuận, Ho Chi Minh City offering 2–4 hour local delivery. Instead of fitting seasonal bouquets, variant pricing rules, and local delivery workflows into a closed SaaS storefront, the stack was built specifically around the shop's public storefront, internal operations panel, and fulfillment pipeline.\n\nThe full system runs steadily in daily production: customers browse collections, place orders, or reach the shop via Zalo and Messenger, while staff manage inventory, pricing rules, local SEO pages, and role policies from one shared data flow.",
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
      {
        vi: {
          heading: "Kết quả & Bài học",
          bodyMarkdown:
            "Hệ thống đã được đưa vào vận hành thực tế cho cửa hàng: khách xem sản phẩm, đặt hoa hoặc liên hệ trực tiếp qua website tại [thofleur.com](https://thofleur.com), còn đội cửa hàng theo dõi đơn, tồn kho, giá bán và nội dung trong cùng một luồng dữ liệu.\n\nBa ứng dụng — website, bảng điều hành và backend — dùng chung một kho dữ liệu, phục vụ giao hoa trong 2–4 giờ tại TP.HCM. Bài học lớn nhất là giữ luồng đặt hàng thật ngắn trên điện thoại, đồng thời tách rõ quyền nhân viên và dữ liệu vận hành ngay từ đầu; việc tự chủ hạ tầng giúp cửa hàng điều chỉnh quy trình giao hoa theo mùa mà không phải thay đổi nền tảng bên ngoài.",
        },
        en: {
          heading: "Outcome & lessons",
          bodyMarkdown:
            "The system is in daily production for the shop: customers browse products, order flowers, or reach the shop through [thofleur.com](https://thofleur.com), while staff track orders, inventory, pricing, and content through one shared data flow.\n\nThree applications — storefront, operations dashboard, and backend — share one data store and support 2–4 hour local delivery in Ho Chi Minh City. The biggest lesson was keeping the mobile ordering flow short while separating staff permissions and operational data from day one; owning the stack lets the shop adjust seasonal delivery workflows without changing an external platform.",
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
    liveUrl: "https://home.niand.id.vn",
    repositoryUrl: null,
    vi: {
      title: "NianHome",
      shortSummary: "Hệ quản lý tài chính, việc nhà và bếp tự lưu trữ cho một gia đình",
      category: "Sản phẩm · Hệ thống tự lưu trữ",
      description:
        "Ứng dụng web tự lưu trữ gộp tài chính cá nhân, quỹ gia đình, việc nhà và tồn kho bếp — đang dùng thực tế ở bản beta.",
      highlight:
        "Tách bạch phạm vi cá nhân và gia đình ngay ở lớp dữ liệu, đối soát số dư bằng giao dịch điều chỉnh thay vì sửa số trực tiếp.",
      role: "Sản phẩm & Full-stack",
      focus: "Kiến trúc hệ thống",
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
      vi: "NianHome được xây dựng cho đúng một gia đình tại Việt Nam (chỉ dùng đơn vị VND, múi giờ `Asia/Ho_Chi_Minh`), xoay quanh thói quen hằng ngày: “Rõ tiền hôm nay, nhẹ việc trong nhà.” Hệ thống không kết nối ngân hàng và không hướng tới mô hình SaaS nhiều tổ chức — toàn bộ xoay quanh việc ghi nhanh một khoản chi trên điện thoại, đối soát lại số dư thực tế trong vài giây và biết hôm nay trong nhà cần làm hoặc mua gì.\n\nDự án hiện được đưa vào sử dụng cá nhân thực tế ở bản beta trên trình duyệt điện thoại và máy tính (`apps/web`), có bản giới thiệu công khai tại [home.niand.id.vn](https://home.niand.id.vn). Ứng dụng di động Flutter (`apps/mobile`) đang tạm dừng phát triển để dồn lực ổn định phiên bản web trước.",
      en: "NianHome is a private home-server system built for a single Vietnamese household (VND-only, `Asia/Ho_Chi_Minh`), centered on the daily loop rather than SaaS multi-tenancy or live bank feeds: recording an expense in seconds on a phone, reconciling against the real cash or bank balance, and seeing what home chores or kitchen items need attention today.\n\nThe web application (`apps/web`) is actively used in personal beta on both mobile and desktop browsers, with a public preview at [home.niand.id.vn](https://home.niand.id.vn), while the Flutter client (`apps/mobile`) is deliberately paused until the web product settles.",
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
      {
        vi: {
          heading: "Kết quả & Bài học",
          bodyMarkdown:
            "Bản beta đã được dùng hằng ngày trên trình duyệt điện thoại và máy tính cho một gia đình tại Việt Nam: ghi chi tiêu nhanh, đối soát số dư thực tế và theo dõi việc nhà, tồn kho bếp trong cùng một ứng dụng.\n\nBa phân hệ — Tài chính, Nhà cửa và Nian Kitchen — chạy trên một ứng dụng duy nhất, không kết nối ngân hàng và không quảng cáo. Bài học chính là giữ nguyên tắc chỉ ghi thêm giao dịch điều chỉnh thay vì sửa số dư, và tạm dừng ứng dụng di động để hoàn thiện trải nghiệm web trước khi mở rộng.",
        },
        en: {
          heading: "Outcome & lessons",
          bodyMarkdown:
            "The personal beta is used daily on mobile and desktop browsers by one Vietnamese household: recording expenses quickly, reconciling real balances, and tracking home routines and pantry stock in one app.\n\nThree modules — Finance, Home, and Nian Kitchen — run in a single app with no bank connections and no ads. The main lesson was keeping balances append-only through explicit adjustment entries instead of silent overwrites, and pausing the mobile client until the web experience settles.",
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
    liveUrl: "https://niand.id.vn",
    repositoryUrl: null,
    vi: {
      title: "Nian ID",
      shortSummary: "Portfolio song ngữ và CMS tự lưu trữ trên Cloudflare Workers",
      category: "Danh tính số · Lập trình sáng tạo",
      description:
        "Chính trang web bạn đang xem — hồ sơ cá nhân song ngữ Việt – Anh đi kèm trang quản trị /admin, dữ liệu D1 và ảnh trên R2 của Cloudflare.",
      highlight:
        "Loại bỏ WebGL để trang mở tức thì trên di động, xem trước bản in bằng CSS :has() thuần và quản trị trọn bộ nội dung qua /admin.",
      role: "Lập trình sáng tạo",
      focus: "Thiết kế biên tập & CMS",
      statusLabel: "Trang hiện tại",
      orbitLabel: "Bản in III",
    },
    en: {
      title: "Nian ID",
      shortSummary: "Bilingual portfolio and self-hosted CMS set as a print index",
      category: "Digital identity · Creative code",
      description:
        "The site you are reading — a bilingual Vietnamese and English portfolio paired with an /admin CMS on Cloudflare Workers with D1 and R2 storage.",
      highlight:
        "Replaced 3D WebGL with pure-CSS :has() plate previews for instant mobile loads and a self-hosted /admin editorial CMS.",
      role: "Creative developer",
      focus: "Editorial & CMS",
      statusLabel: "This site",
      orbitLabel: "Plate III",
    },
    context: {
      vi: "Nian ID chính là ứng dụng đang chạy tại [niand.id.vn](https://niand.id.vn) — không chỉ là trang giới thiệu tĩnh mà là một hồ sơ biên tập song ngữ đi kèm hệ thống quản trị nội dung tự lưu trữ. Thay vì dải cuộn ảnh rời rạc, trang chủ tổ chức các dự án thành một bảng mục lục nối thẳng sang từng bài viết chi tiết.\n\nTiếng Việt và tiếng Anh tồn tại ngang hàng trong cùng cấu trúc bảng dịch D1, đi cùng bộ nhớ đệm phản hồi và dữ liệu Workers Response Store (làm mới 5 phút), ảnh WebP tối ưu và quy trình xuất bản khép kín mà không phụ thuộc dịch vụ CMS bên ngoài.",
      en: "Nian ID is the application running at [niand.id.vn](https://niand.id.vn) — not a static landing page, but a bilingual editorial portfolio backed by its own self-hosted CMS. Rather than hiding reasoning behind a screenshot grid, the home page works like a print ledger opening into structured case studies.\n\nVietnamese and English live side by side in D1 translation tables, paired with response and data caching in Workers Response Store (five-minute revalidation), optimized WebP imagery, and an editorial workflow that does not depend on an external CMS.",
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
            "Khu vực `/admin` dùng Next.js Server Actions xác thực qua GitHub OAuth kết hợp danh sách GitHub ID số cố định, kiểm tra lại quyền trên từng hành động và API route. Tệp ảnh hoặc âm thanh được tải trực tiếp vào R2 qua binding của Worker, kiểm tra byte thực tế của tệp (chặn SVG) trước khi chuyển sang trạng thái sẵn sàng.\n\nBiểu mẫu liên hệ công khai dùng mã token ký HMAC, chống gửi trùng bằng idempotency key trên D1 batch, chấm điểm spam, Turnstile, giới hạn tần suất bằng mã băm IP (không lưu IP thô), thông báo Telegram tùy chọn, Workers Logs và Analytics Engine.",
        },
        en: {
          heading: "Self-hosted CMS and operational safeguards",
          bodyMarkdown:
            "The `/admin` workbench uses Next.js Server Actions protected by GitHub OAuth plus a numeric GitHub ID allowlist verified independently on every action and API handler. Media uploads stream into R2 through a Worker route with server-side real-byte validation (blocking SVG) before marking assets ready.\n\nPublic contact submissions enforce signed HMAC form tokens, UUID idempotency keys backed by atomic D1 batches, spam scoring, Turnstile, hashed-IP rate limits (never storing raw client IPs), optional Telegram notifications, Workers Logs, and Analytics Engine.",
        },
      },
      {
        vi: {
          heading: "Kết quả & Bài học",
          bodyMarkdown:
            "Trang chạy hoàn toàn trên gói miễn phí của Cloudflare Workers với D1 và R2; nội dung song ngữ, ảnh dự án và biểu mẫu liên hệ được quản lý trong cùng một CMS thay vì sửa mã nguồn.\n\nHai phiên bản VI/EN và ba hồ sơ dự án chia sẻ một CMS, không dùng WebGL; trang công khai được cache phản hồi 5 phút, chỉ preload bốn file font và ảnh bìa WebP dưới 90 KB. Bài học là ưu tiên tốc độ mở trang trên di động, giữ tương tác gọn nhẹ và đặt giới hạn lưu trữ ngay trong ứng dụng để kiểm soát chi phí.",
        },
        en: {
          heading: "Outcome & lessons",
          bodyMarkdown:
            "The site runs entirely on Cloudflare Workers' free tier with D1 and R2; bilingual content, project imagery, and the contact form are managed through one CMS instead of source edits.\n\nTwo locales and three project dossiers share one CMS with zero WebGL; public pages use a five-minute response cache, preload only four font files, and serve WebP covers under 90 KB. The lesson was to prioritize mobile page loads, keep interactions lean, and enforce storage quotas in the app itself to keep costs predictable.",
        },
      },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000007",
    sectionBase: 7,
    extraBase: 180,
    slug: "kestrel",
    year: "2026",
    bodyKey: "jupiter" as BodyKey,
    liveUrl: null,
    repositoryUrl: "https://github.com/QuocDuong16/kestrel",
    vi: {
      title: "Kestrel",
      shortSummary:
        "Tiện ích Windows nhẹ RAM: Dynamic Island, trình tải xuống 16 luồng và gỡ cài đặt 3 lớp",
      category: "Sản phẩm · Tiện ích desktop",
      description:
        "Ứng dụng desktop Windows viết bằng Tauri v2, Rust và React, gom Dynamic Island không chiếm focus, trình quản lý tải xuống đa kết nối và công cụ gỡ cài đặt sâu an toàn.",
      highlight:
        "Một tiến trình nền gọn nhẹ: WebView chỉ tạo khi mở dashboard, tải xuống qua aria2c/yt-dlp và gỡ cài đặt có sao lưu – dry-run trước khi xoá.",
      role: "Sản phẩm & Full-stack",
      focus: "Rust · Tauri · Desktop",
      statusLabel: "Đang phát triển",
      orbitLabel: "Bản in IV",
    },
    en: {
      title: "Kestrel",
      shortSummary:
        "Low-RAM Windows utility: Dynamic Island, 16-connection download manager, and 3-layer uninstaller",
      category: "Product · Desktop utility",
      description:
        "A Windows desktop app built with Tauri v2, Rust, and React, combining a focus-safe Dynamic Island, a multi-connection download manager, and a safe deep uninstaller.",
      highlight:
        "A lean background process: WebView is created only for the dashboard, downloads run through aria2c/yt-dlp, and uninstalls require backup and dry-run confirmation before anything is removed.",
      role: "Product & Full-stack",
      focus: "Rust · Tauri · Desktop",
      statusLabel: "In development",
      orbitLabel: "Plate IV",
    },
    context: {
      vi: "Kestrel là tiện ích Windows 10/11 mã nguồn mở đang phát triển, gom ba công cụ hay phải cài rời thành một ứng dụng nhẹ: Dynamic Island ở mép trên màn hình, trình quản lý tải xuống theo phong cách IDM và công cụ gỡ cài đặt sâu. Mã nguồn công khai tại [github.com/QuocDuong16/kestrel](https://github.com/QuocDuong16/kestrel), kèm các bản phát hành trên [GitHub Releases](https://github.com/QuocDuong16/kestrel/releases/latest).\n\nDự án ưu tiên hai thứ khó đi cùng nhau trên Windows: can thiệp sâu vào hệ thống nhưng không làm phiền khi đang làm việc, và tiết kiệm RAM khi chạy nền.",
      en: "Kestrel is an open-source Windows 10/11 utility in active development that bundles three tools that usually require separate installs: a top-edge Dynamic Island, an IDM-style download manager, and a deep uninstaller. The source is public at [github.com/QuocDuong16/kestrel](https://github.com/QuocDuong16/kestrel), with builds on [GitHub Releases](https://github.com/QuocDuong16/kestrel/releases/latest).\n\nThe project prioritizes two things that are hard to combine on Windows: deep system integration without interrupting work, and low RAM use while running in the background.",
    },
    sections: [
      {
        vi: {
          heading: "Dynamic Island không chiếm focus",
          bodyMarkdown:
            "Cửa sổ Dynamic Island nằm giữa mép trên màn hình chính nhưng dùng cờ Win32 `WS_EX_NOACTIVATE` và `WS_EX_TOOLWINDOW` để không cướp focus, đồng thời cho phép click xuyên qua phần nền trong suốt để tab trình duyệt phía sau vẫn bấm được. Khi có game hoặc video toàn màn hình, tiện ích tự ẩn.\n\nTrạng thái sống hiển thị tốc độ tải, vòng tiến độ, toast hoàn tất/lỗi kèm mở thư mục, điều khiển media Windows SMTC (Spotify, Chrome, Edge, VLC, Apple Music), kéo-thả hoặc `Ctrl+V` để tải nhanh và phím tắt `Alt+K`.",
        },
        en: {
          heading: "A Dynamic Island that never steals focus",
          bodyMarkdown:
            "The Dynamic Island sits at the top-centre of the primary monitor but uses Win32 flags `WS_EX_NOACTIVATE` and `WS_EX_TOOLWINDOW` so it never steals focus, while a click-through transparent border keeps browser tabs behind it clickable. It hides automatically during fullscreen games or videos.\n\nLive states show download speed, a progress ring, completion/error toasts with one-click folder reveal, Windows SMTC media controls (Spotify, Chrome, Edge, VLC, Apple Music), drag-and-drop or `Ctrl+V` quick capture, and the `Alt+K` shortcut.",
        },
      },
      {
        vi: {
          heading: "Tải xuống đa luồng & gỡ cài đặt 3 lớp",
          bodyMarkdown:
            "Trình tải xuống chạy sidecar `aria2c` ẩn với 16 kết nối (`-x 16 -s 16 -k 1M`), tự động fallback sang `yt-dlp` cho URL mạng xã hội, cài FFmpeg theo nhu cầu cho video 1080p/4K và có extension Chrome Manifest V3 bắt link tải lớn qua cầu HTTP/WebSocket cục bộ có token.\n\nCông cụ gỡ cài đặt quét cả ba nhánh Registry, kiểm tra tiến trình đang chạy và chấm điểm rác còn sót; mọi thao tác đi qua ba lớp an toàn: chặn cứng thư mục hệ thống, tự xuất `.reg` + tạo System Restore Point, rồi yêu cầu xác nhận và chuyển vào Recycle Bin thay vì xoá vĩnh viễn.",
        },
        en: {
          heading: "Multi-connection downloads & 3-layer uninstall",
          bodyMarkdown:
            "The download manager runs a hidden `aria2c` sidecar with 16 connections (`-x 16 -s 16 -k 1M`), falls back to `yt-dlp` for social URLs, installs FFmpeg on demand for 1080p/4K video, and ships a Manifest V3 Chrome extension that captures large downloads through a token-authenticated local HTTP/WebSocket bridge.\n\nThe uninstaller scans all three Registry hives, checks running processes, and scores leftover files; every action passes three safety layers: a hardcoded system-folder blocklist, automatic `.reg` export plus a System Restore Point, and explicit dry-run confirmation that moves leftovers to the Recycle Bin instead of deleting permanently.",
        },
      },
      {
        vi: {
          heading: "Kết quả & Bài học",
          bodyMarkdown:
            "Bản phát triển đã có 66 bản phát hành gắn tag, hiện ở v0.11.8, gói gọn 16 kết nối tải xuống, 3 lớp an toàn khi gỡ cài đặt và WebView chỉ khởi tạo khi mở dashboard để trả RAM cho Windows.\n\nBài học là phần khó nhất không nằm ở UI mà ở ranh giới hệ thống: không cướp focus, không xoá nhầm, không giữ WebView sống khi không cần. Mã nguồn mở giúp người dùng tự kiểm chứng các ranh giới đó trước khi cài.",
        },
        en: {
          heading: "Outcome & lessons",
          bodyMarkdown:
            "The project has 66 tagged releases at v0.11.8, covering 16-connection downloads, three uninstall safety layers, and a WebView created only while the dashboard is open so RAM returns to Windows.\n\nThe hardest part was not UI but system boundaries: never steal focus, never delete the wrong thing, never keep a WebView alive when it is not needed. Open source lets users verify those boundaries before installing.",
        },
      },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000008",
    sectionBase: 8,
    extraBase: 190,
    slug: "anve",
    year: "2026",
    bodyKey: "saturn" as BodyKey,
    liveUrl: "https://anve.niand.id.vn",
    repositoryUrl: "https://github.com/QuocDuong16/anve",
    vi: {
      title: "AnVề",
      shortSummary:
        "Ứng dụng Android chia sẻ vị trí gia đình trên sự đồng thuận và độ tin cậy dữ liệu",
      category: "Sản phẩm · An toàn gia đình",
      description:
        "Ứng dụng Android giúp gia đình chia sẻ vị trí có đồng thuận, theo dõi hành trình về nhà và gửi SOS — đang ở giai đoạn alpha test.",
      highlight:
        "Không theo dõi ngầm: quyền chia sẻ do từng thành viên bật/tắt và backend thực thi; mỗi vị trí đi kèm trạng thái độ tin cậy Fresh/Delayed/Stale/Unknown.",
      role: "Sản phẩm & Full-stack",
      focus: "Android · Vị trí & đồng thuận",
      statusLabel: "Alpha test",
      orbitLabel: "Bản in V",
    },
    en: {
      title: "AnVề",
      shortSummary: "Android family location sharing built on consent and data confidence",
      category: "Product · Family safety",
      description:
        "An Android app for family location sharing with explicit consent, safe journey history, and SOS — currently in alpha testing.",
      highlight:
        "No covert tracking: each member controls sharing and the backend enforces it; every location carries Fresh/Delayed/Stale/Unknown confidence.",
      role: "Product & Full-stack",
      focus: "Android · Location & consent",
      statusLabel: "Alpha test",
      orbitLabel: "Plate V",
    },
    context: {
      vi: "AnVề — “Đường về nhà, gần hơn mỗi ngày” — là ứng dụng Android dành cho gia đình nhỏ: phụ huynh dõi con đi học/về muộn, con cái dõi bố mẹ ở xa hoặc các cặp vợ chồng đi làm về muộn. Khác với ứng dụng định vị thông thường, AnVề không chỉ vẽ marker trên bản đồ mà cho người xem biết dữ liệu vị trí mới đến đâu và đáng tin ở mức nào, trong khi quyền chia sẻ luôn nằm trong tay từng thành viên và được backend thực thi.\n\nTrang giới thiệu và đăng ký thử nghiệm đang chạy tại [anve.niand.id.vn](https://anve.niand.id.vn); mã nguồn công khai tại [github.com/QuocDuong16/anve](https://github.com/QuocDuong16/anve). Dự án đang ở giai đoạn alpha test, đã qua kiểm thử tự động các mốc M0–M8 nhưng chưa phát hành trên Google Play.",
      en: "AnVề — “the way home, a little closer every day” — is an Android app for small families: parents check on children commuting home, adult children check on parents far away, and partners coordinate late commutes. Unlike a plain tracker, AnVề shows how recent and trustworthy each location is, while sharing permissions stay with each member and are enforced by the backend.\n\nThe public landing and alpha signup page runs at [anve.niand.id.vn](https://anve.niand.id.vn); the source is public at [github.com/QuocDuong16/anve](https://github.com/QuocDuong16/anve). It is in alpha testing with automated verification through milestones M0–M8, not yet published on Google Play.",
    },
    sections: [
      {
        vi: {
          heading: "Vị trí có đồng thuận & Location Confidence",
          bodyMarkdown:
            "Mỗi thành viên chủ động bật/tắt chia sẻ vị trí; trạng thái này hiển thị rõ trên cả thiết bị lẫn máy chủ và được backend kiểm tra trước khi trả dữ liệu. AnVề không có chế độ theo dõi bí mật và không thay thế dịch vụ cấp cứu chuyên nghiệp.\n\nMỗi điểm vị trí đi kèm nhãn tin cậy Fresh / Delayed / Stale / Unknown dựa trên thời điểm ghi nhận và độ chính xác, giúp người xem hiểu ngay dữ liệu còn mới hay đã cũ thay vì tin mù quáng vào một chấm trên bản đồ.",
        },
        en: {
          heading: "Consent-based location & Location Confidence",
          bodyMarkdown:
            "Each member explicitly enables or disables location sharing; that state is visible on both the device and the server and is enforced by the backend before data is returned. AnVề has no covert tracking mode and does not replace professional emergency services.\n\nEach location sample carries a Fresh / Delayed / Stale / Unknown confidence label based on its timestamp and accuracy, so viewers understand freshness instead of blindly trusting a dot on a map.",
        },
      },
      {
        vi: {
          heading: "Android tiết kiệm pin & đồng bộ ngoại tuyến",
          bodyMarkdown:
            "Ứng dụng viết bằng Kotlin, có Location Engine thích ứng theo mức pin và ràng buộc nền của Android, hàng đợi Room bền vững để đồng bộ ngoại tuyến theo batch với idempotency, cùng bản đồ trực tiếp, hành trình theo ngày, vùng an toàn và lịch sử vị trí mặc định 30 ngày.\n\nLuồng SOS phân biệt rõ mất kết nối tạm thời với tình huống khẩn cấp và gợi ý gọi 113/114/115; phần máy chủ gồm API Go, PostgreSQL/PostGIS, trang landing, `/privacy` và `/delete-account`.",
        },
        en: {
          heading: "Battery-aware Android & offline sync",
          bodyMarkdown:
            "The Kotlin app uses a battery-aware Location Engine that follows Android background constraints, a durable Room queue for batched offline sync with idempotency, plus live map, daily history, place alerts, and 30-day default location history.\n\nThe SOS flow distinguishes temporary connectivity loss from emergencies and points to 113/114/115; the server side includes a Go API, PostgreSQL/PostGIS, the landing page, `/privacy`, and `/delete-account`.",
        },
      },
      {
        vi: {
          heading: "Kết quả & Bài học",
          bodyMarkdown:
            "Dự án đã triển khai mã nguồn và kiểm thử tự động qua các mốc M0–M8: xác thực, Family Circle, Location Engine, live map, lịch sử, cảnh báo vùng, SOS, chẩn đoán và an toàn hành trình. Phần còn chờ kiểm chứng bên ngoài gồm Google Sign-In/Maps/FCM với project thật và chạy thực địa trên điện thoại Android vật lý.\n\nBài học là thiết kế quyền riêng tư và độ tin cậy ngay từ mô hình dữ liệu: không có chế độ theo dõi ngầm, mọi chia sẻ đều có đồng thuận và trạng thái độ tin cậy là một phần của API thay vì lớp trang trí.",
        },
        en: {
          heading: "Outcome & lessons",
          bodyMarkdown:
            "The project has source and automated verification through M0–M8: authentication, Family Circle, Location Engine, live map, history, place alerts, SOS, diagnostics, and safe journey. Remaining external validation includes real Google Sign-In/Maps/FCM projects and field testing on physical Android devices.\n\nThe lesson was designing privacy and trust into the data model from the start: no covert mode, consent on every share, and confidence carried by the API rather than painted on as a UI layer.",
        },
      },
    ],
  },
  {
    id: "10000000-0000-4000-8000-000000000009",
    sectionBase: 9,
    extraBase: 200,
    slug: "niandio",
    year: "2026",
    bodyKey: "mercury" as BodyKey,
    liveUrl: "https://niand.io.vn",
    repositoryUrl: null,
    vi: {
      title: "Niandio",
      shortSummary: "Website báo giá với 16 dịch vụ, 5 nhóm và 21 hạng mục minh bạch",
      category: "Thiết kế & nội dung · Website báo giá",
      description:
        "Website báo giá dịch vụ thiết kế website trình bày 16 dịch vụ chia 5 nhóm từ 1 triệu, 21 hạng mục so sánh và 17 trang dịch vụ chi tiết.",
      highlight:
        "Không có chữ “liên hệ để biết thêm”: giá, phí bên thứ ba, thanh toán 40/30/30 và quyền sở hữu mã nguồn – tài khoản – dữ liệu được nói rõ trước khi go-live.",
      role: "Thiết kế & phát triển web",
      focus: "Sản phẩm dịch vụ & SEO",
      statusLabel: "Đang vận hành",
      orbitLabel: "Bản in VI",
    },
    en: {
      title: "Niandio",
      shortSummary: "Pricing site with 16 services, 5 groups, and 21 transparent line items",
      category: "Design & content · Pricing site",
      description:
        "A web-design pricing site presenting 16 services in 5 groups from 1M VND, 21 comparison rows, and 17 dedicated service pages.",
      highlight:
        "No “contact us for pricing”: prices, third-party fees, 40/30/30 payment milestones, and ownership of code, accounts, and data are stated before go-live.",
      role: "Design & web development",
      focus: "Service design & SEO",
      statusLabel: "Live",
      orbitLabel: "Plate VI",
    },
    context: {
      vi: "Niandio (niand.io.vn) là website báo giá dịch vụ thiết kế website, công khai 16 dịch vụ chia 5 nhóm — từ Landing Page 1–2 triệu đến Shop Chuyên Nghiệp 16–22 triệu và hai gói dự án riêng báo theo phạm vi — kèm bảng so sánh 21 hạng mục, 17 trang dịch vụ và các khoản phí định kỳ được liệt kê trước khi go-live.\n\nMục tiêu của trang là thay câu trả lời “liên hệ để biết thêm” bằng phạm vi, mốc thời gian, thanh toán 40/30/30 và quyền sở hữu rõ ràng để khách tự chọn mức đầu tư phù hợp. Trang đang vận hành tại [niand.io.vn](https://niand.io.vn).",
      en: "Niandio (niand.io.vn) is a pricing website for web-design services, publishing 16 services in 5 groups — from a 1–2M VND landing page to a 16–22M VND professional shop plus two scope-based custom engagements — alongside 21 comparison rows, 17 service pages, and recurring fees listed before go-live.\n\nThe goal is to replace “contact us for pricing” with clear scope, timelines, 40/30/30 payment milestones, and ownership so visitors can choose the right investment level themselves. It is live at [niand.io.vn](https://niand.io.vn).",
    },
    sections: [
      {
        vi: {
          heading: "Minh bạch phạm vi & giá",
          bodyMarkdown:
            "Danh mục được tổ chức thành 5 nhóm dạng accordion — Starter Websites, Business Websites, Catalogue & Commerce, Industry Solutions và Custom Development — với bộ lọc theo 6 nhu cầu và bảng so sánh 21 hạng mục chia 3 tiêu chí. Mỗi dịch vụ nêu rõ giá, thời gian tính bằng ngày làm việc, tính năng, thanh toán 3 đợt 40/30/30 và ranh giới với phí bên thứ ba như tên miền, hạ tầng, cổng thanh toán, vận chuyển và email/SMS.\n\n17 trang dịch vụ đi sâu vào “phù hợp nhất khi nào / chưa phù hợp nếu…”, ví dụ triển khai, quy trình có mốc thời gian và 8–11 FAQ riêng; nút báo giá trên mỗi trang mở form với dịch vụ đã chọn sẵn. Bảng mặt bằng giá thị trường 12/2026 đặt giá Niandio cạnh các phân khúc chung, ghi rõ loại nguồn và không nêu tên đối thủ.",
        },
        en: {
          heading: "Transparent scope & pricing",
          bodyMarkdown:
            "The catalog is organized into 5 accordion groups — Starter Websites, Business Websites, Catalogue & Commerce, Industry Solutions, and Custom Development — with a 6-need finder and a 21-row comparison table across 3 criteria sets. Each service states its price, duration in working days, features, three-stage 40/30/30 payment, and the boundary with third-party costs such as domain, hosting, payment gateway, shipping, and email/SMS.\n\n17 service pages go deeper into best-fit and non-fit cases, implementation examples, a timelineed process, and 8–11 page-specific FAQs; each CTA opens the quote form with that service preselected. A 12/2026 market benchmark places Niandio's prices alongside market segments by source type without naming competitors.",
        },
      },
      {
        vi: {
          heading: "Tối ưu tìm kiếm & chuyển đổi",
          bodyMarkdown:
            "Mỗi dịch vụ đều gắn với Technical SEO, Core Web Vitals (LCP ≤ 2,5s · INP ≤ 200ms · CLS ≤ 0,1) và Page Experience; danh mục, giá, bảng so sánh và FAQ dùng chung một nguồn dữ liệu để trang chủ, 17 trang dịch vụ, sitemap 21 URL và JSON-LD (đủ 16 Offer cùng founder) luôn khớp nhau.\n\nSite build tĩnh bằng Astro, phục vụ qua Cloudflare Workers với form báo giá gửi về Telegram và Email Routing, không lưu lead trên server. Điểm chạm chuyển đổi gồm CTA “Nhận báo giá trong 24h”, liên kết `?dv=` chọn sẵn dịch vụ và trang “AI làm web rẻ — cho đến khi có chuyện” với 8 rủi ro cùng checklist 10 câu hỏi trước khi đặt cọc, xử lý phản đối trước khi liên hệ.",
        },
        en: {
          heading: "Search visibility & conversion",
          bodyMarkdown:
            "Every service is tied to Technical SEO, Core Web Vitals (LCP ≤ 2.5s · INP ≤ 200ms · CLS ≤ 0.1), and Page Experience; catalog, prices, comparison rows, and FAQs share one data source so the homepage, 17 service pages, 21-URL sitemap, and JSON-LD (all 16 Offers plus founder) stay in sync.\n\nThe site is built as static Astro output served by Cloudflare Workers, with quote submissions routed to Telegram and Email Routing and no leads stored on the server. Conversion touchpoints include a “quote within 24h” CTA, `?dv=` preselected-service links, and an “AI makes websites cheap — until it doesn't” risk page with 8 failure modes and a 10-question checklist before deposit.",
        },
      },
      {
        vi: {
          heading: "Kết quả & Bài học",
          bodyMarkdown:
            "Website đang vận hành công khai với 16 dịch vụ / 5 nhóm, 21 hạng mục so sánh, 17 trang dịch vụ, quy trình 5 bước và thanh toán chia 3 đợt; thông điệp cốt lõi là “Không chỉ đẹp. Phải bán được hàng.”\n\nBài học là với dịch vụ B2B nhỏ, sự rõ ràng về phạm vi, nguồn giá và quyền sở hữu có giá trị hơn hiệu ứng hào nhoáng; việc đưa cả mốc chậm phản hồi nghiệm thu, cơ chế giải quyết tranh chấp và thời hạn xoá tin nhắn lên trang pháp lý giúp khách yên tâm trước khi gửi yêu cầu.",
        },
        en: {
          heading: "Outcome & lessons",
          bodyMarkdown:
            "The site is live with 16 services in 5 groups, 21 comparison rows, 17 service pages, a five-step process, and three payment stages; its core message is “not just pretty — it has to sell.”\n\nThe lesson is that for small B2B services, clarity about scope, pricing sources, and ownership beats flashy effects; publishing acceptance-response timelines, dispute resolution, and message-retention limits on the legal pages builds confidence before an enquiry is sent.",
        },
      },
    ],
  },
] as const;

const tx = db;
{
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
      email: "contact@niand.id.vn",
      location: "Việt Nam",
      timezone: "UTC+7",
      acceptingWork: true,
    })
    .onConflictDoUpdate({
      target: profiles.id,
      set: {
        email: "contact@niand.id.vn",
        location: "Việt Nam",
        timezone: "UTC+7",
        acceptingWork: true,
        updatedAt: new Date(),
      },
    });

  for (const translation of [
    {
      profileId: PROFILE_ID,
      locale: "vi" as const,
      displayName: "Nguyễn Võ Quốc Dương",
      professionalTitle: "Lập trình viên full-stack & hạ tầng",
      availabilityLabel: "Đang nhận dự án thiết kế & xây dựng web",
      heroEyebrow: "№ 04 · BẢN GIẤY 2026",
      heroTitle: "Ý tưởng, hệ thống & những chi tiết nhỏ",
      heroAccent: "trên trang giấy mộc.",
      heroIntro:
        "Mình thiết kế giao diện, lập trình web full-stack và xây dựng hệ thống tự vận hành cho cửa hàng, đội sản phẩm và doanh nghiệp nhỏ — làm việc song ngữ Việt – Anh.",
      seoTitle: "Nian · Nguyễn Võ Quốc Dương — Hồ sơ biên tập & Mục lục dự án",
      seoDescription:
        "Portfolio song ngữ của Nguyễn Võ Quốc Dương (Nian) — thiết kế giao diện, lập trình web full-stack và xây dựng hệ thống tự chủ cho cửa hàng, đội sản phẩm và doanh nghiệp nhỏ.",
    },
    {
      profileId: PROFILE_ID,
      locale: "en" as const,
      displayName: "Quoc Duong Nguyen",
      professionalTitle: "Full-stack developer & infrastructure",
      availabilityLabel: "Open to design & web engineering projects",
      heroEyebrow: "№ 04 · PAPER EDITION 2026",
      heroTitle: "Ideas, systems & tiny details",
      heroAccent: "set on bone paper.",
      heroIntro:
        "I design interfaces, build full-stack web products, and create self-hosted systems for shops, product teams, and small businesses — working in Vietnamese and English.",
      seoTitle: "Nian · Quoc Duong Nguyen — Editorial Dossier & Paper Index",
      seoDescription:
        "Bilingual portfolio of Quoc Duong Nguyen (Nian) — interface design, full-stack web development, and self-hosted systems for shops, product teams, and small businesses.",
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
      lead: "Mình là Nguyễn Võ Quốc Dương (Nian) — thiết kế và lập trình trọn vẹn từ cấu trúc dữ liệu đến giao diện hoàn thiện.",
      bodyMarkdown:
        "Công việc của mình trải dài từ **kiến trúc sản phẩm**, **hệ thống giao diện** đến **lập trình web full-stack và hạ tầng tự vận hành**. Mình nhận xây dựng website, sản phẩm web và công cụ nội bộ cho cửa hàng, đội sản phẩm và doanh nghiệp nhỏ, làm việc song ngữ Việt – Anh theo múi giờ UTC+7 và thường phản hồi trong 1–2 ngày làm việc.\n\nMình ưu tiên hạ tầng gọn nhẹ, tự chủ dữ liệu và hiệu năng thực tế trên mọi màn hình.",
      quote:
        "Giao diện tốt không cần phô diễn kỹ thuật; nó giúp người dùng đọc và làm việc ngay lập tức.",
    },
    {
      aboutPageId: ABOUT_ID,
      locale: "en" as const,
      eyebrow: "Product, design & web engineering",
      heading: "About Nian",
      lead: "I'm Quoc Duong Nguyen (Nian) — I take products from data model and interface architecture through to production code.",
      bodyMarkdown:
        "My work spans **product architecture**, **UI systems**, and **full-stack web engineering with self-hosted infrastructure**. I build websites, web products, and internal tools for shops, product teams, and small businesses, working in Vietnamese and English from UTC+7, usually replying within 1–2 business days.\n\nI prefer lean, self-hosted setups where data ownership, typography, and browser performance reinforce each other.",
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
      value: "06",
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
    {
      id: "20000000-0000-4000-8000-000000000003",
      aboutPageId: ABOUT_ID,
      value: "UTC+7",
      labelVi: "Múi giờ làm việc",
      labelEn: "Working timezone",
      sortOrder: 3,
    },
    {
      id: "20000000-0000-4000-8000-000000000004",
      aboutPageId: ABOUT_ID,
      value: "1–2 ngày",
      labelVi: "Phản hồi qua email",
      labelEn: "Reply by email",
      sortOrder: 4,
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

  for (const link of [
    {
      id: "50000000-0000-4000-8000-000000000001",
      platform: "github",
      label: "GitHub",
      url: "https://github.com/QuocDuong16",
      iconKey: "arrow",
      sortOrder: 1,
    },
    {
      id: "50000000-0000-4000-8000-000000000002",
      platform: "zalo",
      label: "Zalo",
      url: "https://zalo.me/0788807068",
      iconKey: "arrow",
      sortOrder: 2,
    },
    {
      id: "50000000-0000-4000-8000-000000000003",
      platform: "phone",
      label: "0788 807 068",
      url: "tel:+84788807068",
      iconKey: "arrow",
      sortOrder: 3,
    },
    {
      id: "50000000-0000-4000-8000-000000000004",
      platform: "facebook",
      label: "Facebook",
      url: "https://www.facebook.com/may16.duong.nguyen",
      iconKey: "arrow",
      sortOrder: 4,
    },
    {
      id: "50000000-0000-4000-8000-000000000005",
      platform: "messenger",
      label: "Messenger",
      url: "https://m.me/may16.duong.nguyen",
      iconKey: "arrow",
      sortOrder: 5,
    },
  ]) {
    await tx
      .insert(socialLinks)
      .values({ ...link, published: true })
      .onConflictDoUpdate({
        target: socialLinks.id,
        set: {
          platform: link.platform,
          label: link.label,
          url: link.url,
          iconKey: link.iconKey,
          sortOrder: link.sortOrder,
          published: true,
          updatedAt: new Date(),
        },
      });
  }
}

sqlite.close();
log.info("seeded bilingual portfolio content");

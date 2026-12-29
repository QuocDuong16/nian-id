import type { BodyKey } from "@/db/schema";
import type { Locale } from "@/lib/locales";

export type ProjectGroup = "product" | "design" | "creative";

export const DATA_MARKS: Partial<Record<BodyKey, string>> = {
  sun: "#f6b84c",
  earth: "#4e89bb",
  mars: "#ad5837",
  jupiter: "#b99571",
  saturn: "#c4aa6b",
};

const FALLBACK_MARK_PALETTE = ["#f6b84c", "#4e89bb", "#ad5837", "#b99571", "#c4aa6b"] as const;

export function projectMarkColor(bodyKey: BodyKey | null, orderIndex: number): string {
  if (bodyKey && DATA_MARKS[bodyKey]) {
    return DATA_MARKS[bodyKey];
  }
  const safeIndex =
    ((orderIndex % FALLBACK_MARK_PALETTE.length) + FALLBACK_MARK_PALETTE.length) %
    FALLBACK_MARK_PALETTE.length;
  return FALLBACK_MARK_PALETTE[safeIndex] ?? "#f6b84c";
}

const ROMAN_NUMERALS: Array<[number, string]> = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

export function toRoman(num: number): string {
  if (!Number.isFinite(num) || num < 1) return "I";
  let remaining = Math.floor(num);
  let out = "";
  for (const [value, symbol] of ROMAN_NUMERALS) {
    while (remaining >= value) {
      out += symbol;
      remaining -= value;
    }
  }
  return out;
}

export function deriveProjectGroup(input: {
  capabilitySlugs: string[];
  category: string;
  role: string;
}): ProjectGroup {
  if (input.capabilitySlugs.includes("creative-code") || /creative|lab/i.test(input.category)) {
    return "creative";
  }
  if (
    /sản phẩm|product|system|data/i.test(input.category) ||
    input.capabilitySlugs.includes("product-strategy")
  ) {
    return "product";
  }
  return "design";
}

export const FALLBACK_PLATES: Record<
  string,
  { url: string; captionVi: string; captionEn: string }
> = {
  thofleur: {
    url: "/plates/thofleur.webp",
    captionVi:
      "Bản in I — Website bán hoa, bảng điều hành vận hành và hạ tầng tự lưu trữ của Thơ Fleur.",
    captionEn: "Plate I — Storefront, operations dashboard, and self-hosted stack for Thơ Fleur.",
  },
  "nian-home": {
    url: "/plates/nian-home.webp",
    captionVi: "Bản in II — Tài chính, việc nhà và bếp trên một hệ thống tự lưu trữ.",
    captionEn: "Plate II — Finance, home routines, and kitchen inventory in one self-hosted app.",
  },
  "nian-id": {
    url: "/plates/nian-id.webp",
    captionVi: "Bản in III — Mục lục biên tập song ngữ, CMS tự lưu trữ và tốc độ mở tức thì.",
    captionEn: "Plate III — Bilingual editorial index, self-hosted CMS, and instant load.",
  },
  kestrel: {
    url: "/plates/kestrel.webp",
    captionVi:
      "Bản in IV — Tiện ích Windows nhẹ RAM: Dynamic Island, trình tải xuống 16 luồng và gỡ cài đặt 3 lớp.",
    captionEn:
      "Plate IV — Low-RAM Windows utility: Dynamic Island, 16-connection downloads, and a 3-layer uninstaller.",
  },
  anve: {
    url: "/plates/anve.webp",
    captionVi:
      "Bản in V — Chia sẻ vị trí gia đình trên sự đồng thuận, đang ở giai đoạn alpha test.",
    captionEn: "Plate V — Consent-based family location sharing, currently in alpha testing.",
  },
  niandio: {
    url: "/plates/niandio.webp",
    captionVi:
      "Bản in VI — Website báo giá thiết kế website với 16 dịch vụ, 5 nhóm và 21 hạng mục minh bạch.",
    captionEn:
      "Plate VI — Web-design pricing site with 16 services, 5 groups, and 21 transparent line items.",
  },
};

export function resolveProjectPlate(
  project: {
    slug: string;
    heroImageUrl: string | null;
    heroCaption: string | null;
    shortSummary: string;
  },
  locale: Locale,
): { url: string | null; caption: string } {
  const fallback = FALLBACK_PLATES[project.slug];
  if (project.heroImageUrl) {
    return {
      url: project.heroImageUrl,
      caption: project.heroCaption?.trim() || project.shortSummary,
    };
  }
  if (fallback) {
    return {
      url: fallback.url,
      caption: locale === "vi" ? fallback.captionVi : fallback.captionEn,
    };
  }
  return {
    url: null,
    caption: project.heroCaption?.trim() || project.shortSummary,
  };
}

/** `sizes` of the essay cover: the page container (`--max-w`, `--gutter`), full width. */
export const PLATE_SIZES = "(max-width: 1220px) calc(100vw - 2 * clamp(20px, 4vw, 56px)), 1108px";

/**
 * Static covers ship `<slug>-720.webp` and `<slug>-1000.webp` next to the
 * 1200w original (WebP q82), so phones only download what their DPR needs.
 * CMS-hosted heroes return undefined and keep the single `src`.
 */
export function plateSrcSet(url: string | null): string | undefined {
  if (!url?.startsWith("/plates/") || !url.endsWith(".webp")) return undefined;
  const base = url.slice(0, -".webp".length);
  return `${base}-720.webp 720w, ${base}-1000.webp 1000w, ${url} 1200w`;
}

export const PROJECT_DETAIL_PLATES: Record<
  string,
  { url: string; width: number; height: number; captionVi: string; captionEn: string }
> = {
  thofleur: {
    url: "/plates/thofleur-detail.webp",
    width: 1200,
    height: 750,
    captionVi: "Giao diện cửa hàng thực tế — trang danh mục Hộp hoa mica trên thofleur.com.",
    captionEn: "Live storefront interface — the Hộp hoa mica category page on thofleur.com.",
  },
  "nian-home": {
    url: "/plates/nian-home-detail.webp",
    width: 1200,
    height: 750,
    captionVi: "Giao diện NianHome — dòng thời gian “Một ngày trong nhà” với dữ liệu mẫu.",
    captionEn: "NianHome interface — the “Một ngày trong nhà” day timeline with sample data.",
  },
  "nian-id": {
    url: "/plates/nian-id-detail.webp",
    width: 1200,
    height: 750,
    captionVi: "Trang case study Thơ Fleur — bố cục biên tập và bộ lọc trực quan của Nian ID.",
    captionEn: "The Thơ Fleur case study — Nian ID's editorial layout and visual system.",
  },
  kestrel: {
    url: "/plates/kestrel-detail.webp",
    width: 1200,
    height: 750,
    captionVi: "Kho mã nguồn công khai và các bản phát hành Kestrel trên GitHub.",
    captionEn: "Kestrel's public source repository and GitHub releases.",
  },
  anve: {
    url: "/plates/anve-detail.webp",
    width: 1200,
    height: 750,
    captionVi: "Màn hình chẩn đoán vị trí trong ứng dụng Android AnVề (ảnh thực tế từ CI).",
    captionEn: "The location diagnostics screen in the AnVề Android app (real CI screenshot).",
  },
  niandio: {
    url: "/plates/niandio-detail.webp",
    width: 1200,
    height: 750,
    captionVi: "Trang báo giá Niandio — 16 dịch vụ, 5 nhóm, 21 hạng mục và phạm vi bàn giao.",
    captionEn: "Niandio pricing page — 16 services, 5 groups, 21 line items, and delivery scope.",
  },
};

export function resolveProjectDetailPlate(
  slug: string,
  locale: Locale,
): { url: string; width: number; height: number; caption: string } | null {
  const plate = PROJECT_DETAIL_PLATES[slug];
  if (!plate) return null;
  return {
    url: plate.url,
    width: plate.width,
    height: plate.height,
    caption: locale === "vi" ? plate.captionVi : plate.captionEn,
  };
}

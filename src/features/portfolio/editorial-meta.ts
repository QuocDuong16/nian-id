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
  "nian-home": {
    url: "/plates/nian-home.jpg",
    captionVi: "Bản in I — Nhịp sống thường ngày trên một dòng thời gian duy nhất.",
    captionEn: "Plate I — Everyday routines arranged on a single coherent timeline.",
  },
  vong: {
    url: "/plates/vong.jpg",
    captionVi: "Bản in II — Khoảng lặng giữa những câu chuyện và ký ức địa phương.",
    captionEn: "Plate II — Quiet pauses between local voices and shared memory.",
  },
  "nian-id": {
    url: "/plates/nian-id.jpg",
    captionVi: "Bản in III — Cấu trúc biên tập, tổng hợp Web Audio và tốc độ tức thì.",
    captionEn: "Plate III — Editorial ledger, procedural Web Audio, and instant load.",
  },
  "signal-room": {
    url: "/plates/signal-room.jpg",
    captionVi: "Bản in IV — Tách bạch lớp quyết định khỏi lớp dữ liệu nền.",
    captionEn: "Plate IV — Separating the decision layer from background telemetry.",
  },
  "quiet-hours": {
    url: "/plates/quiet-hours.jpg",
    captionVi: "Bản in V — Vùng thử nghiệm chậm với ánh sáng, tần số và chất liệu giấy.",
    captionEn: "Plate V — Slow after-hours studies in light, frequencies, and paper.",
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

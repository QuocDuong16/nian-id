import { describe, expect, test } from "bun:test";
import {
  DATA_MARKS,
  deriveProjectGroup,
  plateSrcSet,
  projectMarkColor,
  resolveProjectPlate,
  toRoman,
} from "./editorial-meta";

describe("editorial-meta", () => {
  test("converts 1-based integers to Roman numerals", () => {
    expect(toRoman(1)).toBe("I");
    expect(toRoman(2)).toBe("II");
    expect(toRoman(3)).toBe("III");
    expect(toRoman(4)).toBe("IV");
    expect(toRoman(5)).toBe("V");
    expect(toRoman(9)).toBe("IX");
    expect(toRoman(14)).toBe("XIV");
    expect(toRoman(0)).toBe("I");
  });

  test("resolves mapped data mark colors and cycles fallback palette", () => {
    expect(projectMarkColor("sun", 0)).toBe("#f6b84c");
    expect(projectMarkColor("earth", 1)).toBe("#4e89bb");
    expect(projectMarkColor("mars", 2)).toBe("#ad5837");
    expect(projectMarkColor("jupiter", 3)).toBe("#b99571");
    expect(projectMarkColor("saturn", 4)).toBe("#c4aa6b");
    expect(DATA_MARKS.sun).toBe("#f6b84c");
    expect(projectMarkColor(null, 0)).toBe("#f6b84c");
    expect(projectMarkColor(null, 5)).toBe("#f6b84c");
    expect(projectMarkColor("mercury", 1)).toBe("#4e89bb");
  });

  test("derives project group cleanly for seeded and custom projects", () => {
    expect(
      deriveProjectGroup({
        capabilitySlugs: ["product-strategy", "self-hosted", "frontend"],
        category: "Sản phẩm chủ lực · Hệ sinh thái sản phẩm",
        role: "Product / Full-stack",
      }),
    ).toBe("product");

    expect(
      deriveProjectGroup({
        capabilitySlugs: ["prototyping", "frontend"],
        category: "Trải nghiệm mobile · Cộng đồng",
        role: "Design / Frontend",
      }),
    ).toBe("design");

    expect(
      deriveProjectGroup({
        capabilitySlugs: ["creative-code", "frontend"],
        category: "Danh tính số · Creative code",
        role: "Creative developer",
      }),
    ).toBe("creative");

    expect(
      deriveProjectGroup({
        capabilitySlugs: ["product-strategy", "ui-systems"],
        category: "Sản phẩm dữ liệu · Vận hành",
        role: "Product designer",
      }),
    ).toBe("product");

    expect(
      deriveProjectGroup({
        capabilitySlugs: ["creative-code", "prototyping"],
        category: "Creative lab · Liên tục",
        role: "Designer / Maker",
      }),
    ).toBe("creative");

    expect(
      deriveProjectGroup({
        capabilitySlugs: ["ui-systems"],
        category: "Editorial interface",
        role: "Designer",
      }),
    ).toBe("design");
  });

  test("resolves project plate preferring CMS media over static fallback", () => {
    const cmsOverride = resolveProjectPlate(
      {
        slug: "nian-home",
        heroImageUrl: "https://cdn.example.com/custom.jpg",
        heroCaption: "Custom CMS caption",
        shortSummary: "Summary",
      },
      "en",
    );
    expect(cmsOverride).toEqual({
      url: "https://cdn.example.com/custom.jpg",
      caption: "Custom CMS caption",
    });

    const fallbackVi = resolveProjectPlate(
      {
        slug: "nian-home",
        heroImageUrl: null,
        heroCaption: null,
        shortSummary: "Summary",
      },
      "vi",
    );
    expect(fallbackVi.url).toBe("/plates/nian-home.webp");
    expect(fallbackVi.caption).toContain("Bản in II");

    const thofleur = resolveProjectPlate(
      {
        slug: "thofleur",
        heroImageUrl: null,
        heroCaption: null,
        shortSummary: "Summary",
      },
      "en",
    );
    expect(thofleur.url).toBe("/plates/thofleur.webp");

    const unknownProject = resolveProjectPlate(
      {
        slug: "brand-new",
        heroImageUrl: null,
        heroCaption: null,
        shortSummary: "Fallback summary",
      },
      "en",
    );
    expect(unknownProject).toEqual({
      url: null,
      caption: "Fallback summary",
    });
  });

  test("describes static cover variants and leaves CMS heroes on a single src", () => {
    expect(plateSrcSet("/plates/thofleur.webp")).toBe(
      "/plates/thofleur-720.webp 720w, /plates/thofleur-1000.webp 1000w, /plates/thofleur.webp 1200w",
    );
    expect(plateSrcSet("https://cdn.example.com/custom.jpg")).toBeUndefined();
    expect(plateSrcSet(null)).toBeUndefined();
  });
});

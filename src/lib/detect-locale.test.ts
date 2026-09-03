import { describe, expect, test } from "bun:test";
import { localeFromAcceptLanguage } from "./detect-locale";

describe("localeFromAcceptLanguage", () => {
  test("prefers Vietnamese when it ranks first in the header", () => {
    expect(localeFromAcceptLanguage("vi-VN,vi;q=0.9,en;q=0.8")).toBe("vi");
    expect(localeFromAcceptLanguage("vi")).toBe("vi");
    expect(localeFromAcceptLanguage("vi;q=0.9,en-US;q=0.8")).toBe("vi");
  });

  test("falls back to English for international visitors", () => {
    expect(localeFromAcceptLanguage("en-US,en;q=0.9")).toBe("en");
    expect(localeFromAcceptLanguage("en-US,en;q=0.9,vi;q=0.5")).toBe("en");
    expect(localeFromAcceptLanguage("fr-FR,fr;q=0.9,ja;q=0.4")).toBe("en");
    expect(localeFromAcceptLanguage("ja-JP")).toBe("en");
  });

  test("respects explicit quality ordering", () => {
    expect(localeFromAcceptLanguage("en;q=0.2,vi;q=1.0")).toBe("vi");
    expect(localeFromAcceptLanguage("vi;q=0.2,en;q=1.0")).toBe("en");
  });

  test("keeps the Vietnamese default without a header", () => {
    expect(localeFromAcceptLanguage(null)).toBe("vi");
    expect(localeFromAcceptLanguage(undefined)).toBe("vi");
    expect(localeFromAcceptLanguage("")).toBe("vi");
  });
});

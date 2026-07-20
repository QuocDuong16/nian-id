import { describe, expect, test } from "bun:test";
import { queryChoice, queryPage, queryValue } from "./filters";

describe("admin URL filters", () => {
  test("normalizes text, choices and pages", () => {
    const params = { q: "  solar  ", status: "published", page: "3" };
    expect(queryValue(params, "q")).toBe("solar");
    expect(queryChoice(params, "status", ["all", "published"] as const, "all")).toBe("published");
    expect(queryPage(params)).toBe(3);
  });

  test("falls back for invalid URL values", () => {
    const params = { status: "unknown", page: "-2" };
    expect(queryChoice(params, "status", ["all", "published"] as const, "all")).toBe("all");
    expect(queryPage(params)).toBe(1);
  });
});

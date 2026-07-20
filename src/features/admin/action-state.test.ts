import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { actionFieldError, actionSuccess, zodActionFailure } from "./action-state";

describe("admin action state", () => {
  test("maps nested validation paths to form field names", () => {
    const schema = z.object({
      slug: z.string().min(2, "Slug is too short."),
      vi: z.object({ title: z.string().min(1, "Title is required.") }),
    });
    const result = schema.safeParse({ slug: "x", vi: { title: "" } });
    if (result.success) throw new Error("Expected invalid fixture");
    expect(zodActionFailure(result.error)).toEqual({
      success: false,
      message: null,
      fieldErrors: {
        slug: ["Slug is too short."],
        "vi.title": ["Title is required."],
      },
      formError: null,
    });
  });

  test("creates stable success and field-error shapes", () => {
    expect(actionSuccess("Saved.").success).toBe(true);
    expect(actionFieldError("slug", "Already used.").fieldErrors.slug).toEqual(["Already used."]);
  });
});

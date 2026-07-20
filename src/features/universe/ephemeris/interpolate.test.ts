import { describe, expect, test } from "bun:test";
import { hermitePosition } from "./interpolate";
import type { PublicEphemerisSample } from "@/features/portfolio/types";

const sample = (
  epochMs: number,
  position: [number, number, number],
  velocity: [number, number, number],
): PublicEphemerisSample => ({
  bodyKey: "earth",
  originBodyKey: "sun",
  epochMs,
  julianDayTdb: 2460000,
  positionAu: position,
  velocityAuPerDay: velocity,
});

describe("hermitePosition", () => {
  test("preserves endpoints and interpolates constant velocity", () => {
    const start = sample(0, [0, 0, 0], [1, 0, 0]);
    const end = sample(86_400_000, [1, 0, 0], [1, 0, 0]);
    expect(hermitePosition(start, end, 0)).toEqual([0, 0, 0]);
    expect(hermitePosition(start, end, 43_200_000)[0]).toBeCloseTo(0.5, 10);
    expect(hermitePosition(start, end, 86_400_000)).toEqual([1, 0, 0]);
  });
});

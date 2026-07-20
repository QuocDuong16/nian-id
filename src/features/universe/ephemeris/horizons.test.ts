import { describe, expect, test } from "bun:test";
import { parseHorizonsVectorCsv } from "./horizons";

describe("parseHorizonsVectorCsv", () => {
  test("parses vector rows between Horizons markers", () => {
    const result = parseHorizonsVectorCsv(
      "header\n$$SOE\n2461241.500000000, A.D. 2026-Jul-20 00:00:00.0000, 1, 2, 3, 0.1, 0.2, 0.3,\n$$EOE\nfooter",
      "earth",
      "sun",
    );
    expect(result).toHaveLength(1);
    expect(result[0]?.positionAu).toEqual([1, 2, 3]);
    expect(result[0]?.velocityAuPerDay).toEqual([0.1, 0.2, 0.3]);
  });
});

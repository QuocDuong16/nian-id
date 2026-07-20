import { describe, expect, test } from "bun:test";
import {
  MAX_PORTFOLIO_DIRECT_INTENSITY,
  MIN_PORTFOLIO_DIRECT_INTENSITY,
  physicalDistanceAu,
  portfolioDirectIntensity,
  presentationPosition,
  relativeSolarIrradiance,
} from "./orbital";

describe("solar lighting distance", () => {
  test("follows inverse-square irradiance before portfolio clamping", () => {
    expect(relativeSolarIrradiance(1)).toBe(1);
    expect(relativeSolarIrradiance(2)).toBe(0.25);
    expect(relativeSolarIrradiance(4)).toBe(0.0625);
  });

  test("clamps direct intensity for inner and outer bodies", () => {
    expect(portfolioDirectIntensity(0.1)).toBe(MAX_PORTFOLIO_DIRECT_INTENSITY);
    expect(portfolioDirectIntensity(30)).toBe(MIN_PORTFOLIO_DIRECT_INTENSITY);
  });

  test("does not confuse compressed presentation distance with physical AU", () => {
    const rawPosition: [number, number, number] = [5, 0, 0];
    const displayPosition = presentationPosition(rawPosition);
    const distanceAu = physicalDistanceAu(rawPosition);

    expect(distanceAu).toBe(5);
    expect(physicalDistanceAu(displayPosition)).not.toBeCloseTo(distanceAu, 5);
    expect(relativeSolarIrradiance(distanceAu)).toBeCloseTo(0.04, 12);
  });
});

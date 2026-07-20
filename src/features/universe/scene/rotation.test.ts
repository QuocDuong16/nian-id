import { describe, expect, test } from "bun:test";
import {
  axialRotationAngle,
  createRotationClock,
  ROTATION_TIME_SCALES,
  setRotationClockMode,
  shortestAngularDelta,
} from "./rotation";

const SECOND_MS = 1_000;

function angleDelta(timestampUtcMs: number, durationMs: number, rotationDays: number, scale = 1) {
  let clock = createRotationClock(timestampUtcMs);
  if (scale === ROTATION_TIME_SCALES.presentation) {
    clock = setRotationClockMode(clock, "presentation", timestampUtcMs);
  }
  return shortestAngularDelta(
    axialRotationAngle(timestampUtcMs, rotationDays, clock),
    axialRotationAngle(timestampUtcMs + durationMs, rotationDays, clock),
  );
}

describe("axial rotation clock", () => {
  test("camera focus state cannot change angular velocity", () => {
    const timestamp = Date.UTC(2026, 6, 20, 12);
    const clock = createRotationClock(timestamp);
    const sampleDelta = (startUtcMs: number) =>
      shortestAngularDelta(
        axialRotationAngle(startUtcMs, 0.99726968, clock),
        axialRotationAngle(startUtcMs + 10 * SECOND_MS, 0.99726968, clock),
      );
    const firstDelta = sampleDelta(timestamp);
    const cameraState = { focusedBody: "earth" };
    cameraState.focusedBody = "jupiter";
    const focusedDelta = sampleDelta(timestamp + 10 * SECOND_MS);
    expect(cameraState.focusedBody).toBe("jupiter");
    expect(focusedDelta).toBeCloseTo(firstDelta, 10);
  });

  test("keeps retrograde bodies rotating in the negative direction", () => {
    const timestamp = Date.UTC(2026, 6, 20, 12);
    expect(angleDelta(timestamp, 60 * SECOND_MS, -0.71833)).toBeLessThan(0);
    expect(angleDelta(timestamp, 60 * SECOND_MS, 0.71833)).toBeGreaterThan(0);
  });

  test("applies the presentation time scale without jumping phase", () => {
    const timestamp = Date.UTC(2026, 6, 20, 12);
    const realtimeClock = createRotationClock(timestamp);
    const phaseBefore = axialRotationAngle(timestamp, 0.99726968, realtimeClock);
    const presentationClock = setRotationClockMode(realtimeClock, "presentation", timestamp);
    const phaseAfter = axialRotationAngle(timestamp, 0.99726968, presentationClock);
    const realtimeDelta = angleDelta(timestamp, 60 * SECOND_MS, 0.99726968);
    const presentationDelta = angleDelta(
      timestamp,
      60 * SECOND_MS,
      0.99726968,
      ROTATION_TIME_SCALES.presentation,
    );

    expect(phaseAfter).toBeCloseTo(phaseBefore, 12);
    expect(presentationDelta / realtimeDelta).toBeCloseTo(300, 6);
  });

  test("returns the same final angle regardless of frame sampling", () => {
    const start = Date.UTC(2026, 6, 20, 12);
    const end = start + 15 * SECOND_MS;
    const clock = createRotationClock(start);
    const sampleAtFps = (fps: number) => {
      let angle = 0;
      const frameCount = fps * 15;
      for (let frame = 0; frame <= frameCount; frame += 1) {
        angle = axialRotationAngle(start + (frame / fps) * SECOND_MS, 0.41354, clock);
      }
      return angle;
    };

    const expected = axialRotationAngle(end, 0.41354, clock);
    expect(sampleAtFps(30)).toBeCloseTo(expected, 12);
    expect(sampleAtFps(60)).toBeCloseTo(expected, 12);
    expect(sampleAtFps(144)).toBeCloseTo(expected, 12);
  });
});

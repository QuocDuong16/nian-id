export type RotationMode = "realtime" | "presentation";

export type RotationClock = {
  anchorUtcMs: number;
  anchorElapsedDays: number;
  mode: RotationMode;
  timeScale: number;
};

export const ROTATION_REFERENCE_EPOCH_MS = Date.UTC(2000, 0, 1, 12);
export const ROTATION_TIME_SCALES: Record<RotationMode, number> = {
  realtime: 1,
  presentation: 300,
};

const DAY_MS = 86_400_000;
const FULL_TURN = Math.PI * 2;

function wrapTurns(turns: number) {
  return ((((turns + 0.5) % 1) + 1) % 1) - 0.5;
}

export function createRotationClock(
  timestampUtcMs: number,
  mode: RotationMode = "realtime",
): RotationClock {
  return {
    anchorUtcMs: timestampUtcMs,
    anchorElapsedDays: (timestampUtcMs - ROTATION_REFERENCE_EPOCH_MS) / DAY_MS,
    mode,
    timeScale: ROTATION_TIME_SCALES[mode],
  };
}

export function rotationElapsedDaysAt(clock: RotationClock, timestampUtcMs: number) {
  return (
    clock.anchorElapsedDays + ((timestampUtcMs - clock.anchorUtcMs) / DAY_MS) * clock.timeScale
  );
}

export function setRotationClockMode(
  clock: RotationClock,
  mode: RotationMode,
  timestampUtcMs: number,
): RotationClock {
  if (mode === clock.mode) return clock;
  return {
    anchorUtcMs: timestampUtcMs,
    anchorElapsedDays: rotationElapsedDaysAt(clock, timestampUtcMs),
    mode,
    timeScale: ROTATION_TIME_SCALES[mode],
  };
}

export function axialRotationAngle(
  timestampUtcMs: number,
  rotationDays: number,
  clock: RotationClock,
) {
  if (!Number.isFinite(rotationDays) || rotationDays === 0) return 0;
  return wrapTurns(rotationElapsedDaysAt(clock, timestampUtcMs) / rotationDays) * FULL_TURN;
}

/**
 * Absolute axial rotation at an explicit epoch, independent of the wall-clock
 * anchor. Used by the time machine where simulated time replaces the clock.
 */
export function absoluteRotationAngle(epochUtcMs: number, rotationDays: number) {
  if (!Number.isFinite(rotationDays) || rotationDays === 0) return 0;
  const elapsedDays = (epochUtcMs - ROTATION_REFERENCE_EPOCH_MS) / DAY_MS;
  return wrapTurns(elapsedDays / rotationDays) * FULL_TURN;
}

export function shortestAngularDelta(fromRadians: number, toRadians: number) {
  return wrapTurns((toRadians - fromRadians) / FULL_TURN) * FULL_TURN;
}

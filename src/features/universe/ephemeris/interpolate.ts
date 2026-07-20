import type { BodyKey } from "@/db/schema";
import type { PublicEphemerisSample } from "@/features/portfolio/types";

export type Vector3Tuple = [number, number, number];

const DAY_MS = 86_400_000;

export function hermitePosition(
  start: PublicEphemerisSample,
  end: PublicEphemerisSample,
  epochMs: number,
): Vector3Tuple {
  const durationDays = (end.epochMs - start.epochMs) / DAY_MS;
  if (durationDays <= 0) return start.positionAu;
  const t = Math.max(0, Math.min(1, (epochMs - start.epochMs) / (end.epochMs - start.epochMs)));
  const t2 = t * t;
  const t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;

  return [0, 1, 2].map(
    (axis) =>
      h00 * start.positionAu[axis]! +
      h10 * durationDays * start.velocityAuPerDay[axis]! +
      h01 * end.positionAu[axis]! +
      h11 * durationDays * end.velocityAuPerDay[axis]!,
  ) as Vector3Tuple;
}

export function interpolateBodies(samples: PublicEphemerisSample[], epochMs: number) {
  const grouped = new Map<BodyKey, PublicEphemerisSample[]>();
  for (const sample of samples) {
    grouped.set(sample.bodyKey, [...(grouped.get(sample.bodyKey) ?? []), sample]);
  }

  const result = new Map<BodyKey, Vector3Tuple>();
  for (const [bodyKey, bodySamples] of grouped) {
    const ordered = bodySamples.toSorted((a, b) => a.epochMs - b.epochMs);
    const endIndex = ordered.findIndex((sample) => sample.epochMs >= epochMs);
    if (endIndex <= 0) {
      const nearest = endIndex === 0 ? ordered[0] : ordered.at(-1);
      if (nearest) result.set(bodyKey, nearest.positionAu);
      continue;
    }
    const start = ordered[endIndex - 1];
    const end = ordered[endIndex];
    if (start && end) result.set(bodyKey, hermitePosition(start, end, epochMs));
  }

  result.set("sun", [0, 0, 0]);
  return result;
}

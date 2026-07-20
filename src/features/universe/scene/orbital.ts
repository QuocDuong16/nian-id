import type { BodyKey } from "@/db/schema";
import { bodyByKey } from "./bodies";
import type { Vector3Tuple } from "@/features/universe/ephemeris/interpolate";

const DEG = Math.PI / 180;
const DAY_MS = 86_400_000;

export const MIN_PORTFOLIO_DIRECT_INTENSITY = 0.18;
export const MAX_PORTFOLIO_DIRECT_INTENSITY = 3.2;

function mod360(value: number) {
  return ((value % 360) + 360) % 360;
}

function solveKepler(meanAnomaly: number, eccentricity: number) {
  let eccentricAnomaly = meanAnomaly + eccentricity * Math.sin(meanAnomaly);
  for (let iteration = 0; iteration < 12; iteration += 1) {
    const delta =
      (eccentricAnomaly - eccentricity * Math.sin(eccentricAnomaly) - meanAnomaly) /
      (1 - eccentricity * Math.cos(eccentricAnomaly));
    eccentricAnomaly -= delta;
    if (Math.abs(delta) < 1e-10) break;
  }
  return eccentricAnomaly;
}

function rotateOrbital(
  xPrime: number,
  yPrime: number,
  inclination: number,
  argumentPerihelion: number,
  ascendingNode: number,
): Vector3Tuple {
  const cw = Math.cos(argumentPerihelion);
  const sw = Math.sin(argumentPerihelion);
  const cO = Math.cos(ascendingNode);
  const sO = Math.sin(ascendingNode);
  const cI = Math.cos(inclination);
  const sI = Math.sin(inclination);
  return [
    (cw * cO - sw * sO * cI) * xPrime + (-sw * cO - cw * sO * cI) * yPrime,
    sw * sI * xPrime + cw * sI * yPrime,
    (cw * sO + sw * cO * cI) * xPrime + (-sw * sO + cw * cO * cI) * yPrime,
  ];
}

export function approximatePosition(bodyKey: BodyKey, epochMs: number, forcedE?: number) {
  const body = bodyByKey.get(bodyKey);
  if (!body?.elements || !body.rates) return null;
  const julianDay = 2440587.5 + epochMs / DAY_MS;
  const centuries = (julianDay - 2451545) / 36525;
  const values = body.elements.map((value, index) => value + body.rates![index]! * centuries);
  const [semiMajor, eccentricity, inclination, longitude, perihelion, node] = values;
  if (
    semiMajor === undefined ||
    eccentricity === undefined ||
    inclination === undefined ||
    longitude === undefined ||
    perihelion === undefined ||
    node === undefined
  ) {
    return null;
  }
  const meanAnomaly = mod360(longitude - perihelion) * DEG;
  const eccentricAnomaly = forcedE ?? solveKepler(meanAnomaly, eccentricity);
  const xPrime = semiMajor * (Math.cos(eccentricAnomaly) - eccentricity);
  const yPrime =
    semiMajor * Math.sqrt(1 - eccentricity * eccentricity) * Math.sin(eccentricAnomaly);
  return rotateOrbital(xPrime, yPrime, inclination * DEG, (perihelion - node) * DEG, node * DEG);
}

export function orbitGuide(bodyKey: BodyKey, epochMs: number) {
  return Array.from({ length: 257 }, (_, index) =>
    approximatePosition(bodyKey, epochMs, (index / 256) * Math.PI * 2),
  ).filter((point): point is Vector3Tuple => point !== null);
}

export function displayDistance(au: number) {
  return 18 + 39 * Math.log2(1 + au * 1.35);
}

export function presentationPosition(vector: Vector3Tuple): Vector3Tuple {
  const length = physicalDistanceAu(vector);
  if (length < 1e-8) return [0, 0, 0];
  const scale = displayDistance(length) / length;
  return [vector[0] * scale, vector[1] * scale, vector[2] * scale];
}

export function physicalDistanceAu(vector: Vector3Tuple) {
  return Math.hypot(...vector);
}

export function relativeSolarIrradiance(distanceAu: number) {
  if (!Number.isFinite(distanceAu) || distanceAu <= 0) return 0;
  return 1 / (distanceAu * distanceAu);
}

export function portfolioDirectIntensity(distanceAu: number) {
  return Math.min(
    MAX_PORTFOLIO_DIRECT_INTENSITY,
    Math.max(MIN_PORTFOLIO_DIRECT_INTENSITY, relativeSolarIrradiance(distanceAu)),
  );
}

export function presentationRadius(radiusKm: number, bodyKey: BodyKey) {
  if (bodyKey === "sun") return 11.5;
  if (bodyKey === "moon") return 0.55;
  return 1.25 + Math.pow(radiusKm / 6371.0084, 0.42) * 1.45;
}

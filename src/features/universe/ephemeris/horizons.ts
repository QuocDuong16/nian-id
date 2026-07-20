import type { BodyKey } from "@/db/schema";

export type ParsedHorizonsSample = {
  bodyKey: BodyKey;
  originBodyKey: BodyKey;
  epochUtc: Date;
  julianDayTdb: number;
  positionAu: [number, number, number];
  velocityAuPerDay: [number, number, number];
};

export const horizonsTargets: Array<{
  bodyKey: BodyKey;
  command: string;
  center: string;
  originBodyKey: BodyKey;
}> = [
  { bodyKey: "mercury", command: "199", center: "500@10", originBodyKey: "sun" },
  { bodyKey: "venus", command: "299", center: "500@10", originBodyKey: "sun" },
  { bodyKey: "earth", command: "399", center: "500@10", originBodyKey: "sun" },
  { bodyKey: "mars", command: "499", center: "500@10", originBodyKey: "sun" },
  { bodyKey: "jupiter", command: "599", center: "500@10", originBodyKey: "sun" },
  { bodyKey: "saturn", command: "699", center: "500@10", originBodyKey: "sun" },
  { bodyKey: "uranus", command: "799", center: "500@10", originBodyKey: "sun" },
  { bodyKey: "neptune", command: "899", center: "500@10", originBodyKey: "sun" },
  { bodyKey: "ceres", command: "2000001", center: "500@10", originBodyKey: "sun" },
  { bodyKey: "pluto", command: "999", center: "500@10", originBodyKey: "sun" },
  { bodyKey: "moon", command: "301", center: "500@399", originBodyKey: "earth" },
];

function finiteNumber(value: string, field: string) {
  const parsed = Number(value.trim());
  if (!Number.isFinite(parsed)) throw new Error(`Invalid Horizons ${field}: ${value}`);
  return parsed;
}

export function parseHorizonsVectorCsv(
  text: string,
  bodyKey: BodyKey,
  originBodyKey: BodyKey,
): ParsedHorizonsSample[] {
  const start = text.indexOf("$$SOE");
  const end = text.indexOf("$$EOE");
  if (start < 0 || end < 0 || end <= start)
    throw new Error(`Missing ephemeris markers for ${bodyKey}`);

  const lines = text
    .slice(start + 5, end)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.map((line) => {
    const fields = line.split(",").map((field) => field.trim());
    if (fields.length < 8) throw new Error(`Unexpected Horizons vector row for ${bodyKey}`);
    const julianDayTdb = finiteNumber(fields[0]!, "julian day");
    return {
      bodyKey,
      originBodyKey,
      epochUtc: new Date((julianDayTdb - 2440587.5) * 86_400_000),
      julianDayTdb,
      positionAu: [
        finiteNumber(fields[2]!, "x"),
        finiteNumber(fields[3]!, "y"),
        finiteNumber(fields[4]!, "z"),
      ],
      velocityAuPerDay: [
        finiteNumber(fields[5]!, "vx"),
        finiteNumber(fields[6]!, "vy"),
        finiteNumber(fields[7]!, "vz"),
      ],
    };
  });
}

export function horizonsUrl(
  baseUrl: string,
  target: (typeof horizonsTargets)[number],
  windowStart: Date,
  windowEnd: Date,
) {
  const parameters = new URLSearchParams({
    format: "json",
    COMMAND: `'${target.command}'`,
    OBJ_DATA: "NO",
    MAKE_EPHEM: "YES",
    EPHEM_TYPE: "VECTORS",
    CENTER: `'${target.center}'`,
    START_TIME: `'${windowStart.toISOString()}'`,
    STOP_TIME: `'${windowEnd.toISOString()}'`,
    STEP_SIZE: "'1 h'",
    OUT_UNITS: "AU-D",
    VEC_TABLE: "2",
    VEC_CORR: "NONE",
    REF_SYSTEM: "ICRF",
    REF_PLANE: "ECLIPTIC",
    TIME_TYPE: "TDB",
    TIME_DIGITS: "FRACSEC",
    CSV_FORMAT: "YES",
  });
  return `${baseUrl}?${parameters.toString()}`;
}

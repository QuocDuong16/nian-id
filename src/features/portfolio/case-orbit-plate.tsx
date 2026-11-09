import type { BodyKey } from "@/db/schema";
import { bodies } from "@/features/universe/scene/bodies";
import {
  approximatePosition,
  orbitGuide,
  physicalDistanceAu,
  presentationPosition,
} from "@/features/universe/scene/orbital";
import type { Locale } from "@/lib/locales";

/**
 * The observatory plate: each case study opens with a geometric figure of its
 * body's orbit, drawn from the same mean-Kepler elements and presentation
 * scale the sky uses. Geometry only — no photography is implied, and the
 * caption states the presentation scale so the figure stays honest.
 */

const VIEW_W = 1120;
const VIEW_H = 500;
const PAD_X = 52;
const PAD_Y = 46;

// Same world orientation as the static plate, so the two read as one sky.
const ALPHA = -Math.PI / 2.5;
const BETA = Math.PI / 3.1;

function normalize(vector: number[]) {
  const length = Math.hypot(vector[0] ?? 0, vector[1] ?? 0, vector[2] ?? 0) || 1;
  return [vector[0]! / length, vector[1]! / length, vector[2]! / length];
}

function cross(a: number[], b: number[]) {
  return [
    a[1]! * b[2]! - a[2]! * b[1]!,
    a[2]! * b[0]! - a[0]! * b[2]!,
    a[0]! * b[1]! - a[1]! * b[0]!,
  ];
}

function dot(a: number[], b: number[]) {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}

const EYE = normalize([
  Math.sin(BETA) * Math.cos(ALPHA),
  Math.cos(BETA),
  Math.sin(BETA) * Math.sin(ALPHA),
]);
const Z_AXIS = normalize([-EYE[0]!, -EYE[1]!, -EYE[2]!]);
const X_AXIS = normalize(cross([0, 1, 0], Z_AXIS));
const Y_AXIS = cross(Z_AXIS, X_AXIS);

type PlateProps = {
  locale: Locale;
  bodyKey: BodyKey;
  projectTitle: string;
  renderedAt: number;
};

export function CaseOrbitPlate({ locale, bodyKey, projectTitle, renderedAt }: PlateProps) {
  const definition = bodies.find((body) => body.key === bodyKey);
  if (!definition) return null;

  const isSun = bodyKey === "sun";
  const orbiting = bodies.filter(
    (body) => body.elements && body.key !== "sun" && body.key !== "moon",
  );
  const primary = isSun ? null : (orbiting.find((body) => body.key === bodyKey) ?? null);
  if (!isSun && !primary) return null;

  // Context: every orbit at or inside the primary one, faintly.
  const contextBodies = orbiting.filter((body) => {
    if (isSun) return true;
    return (body.elements?.[0] ?? Infinity) < (primary!.elements?.[0] ?? Infinity);
  });

  const project = (world: number[]) => ({
    x: dot(world, X_AXIS),
    y: dot(world, Y_AXIS),
  });

  const primaryGuide = primary
    ? orbitGuide(primary.key, renderedAt)
        .map((point) => presentationPosition(point))
        .map(project)
    : [];
  const contextGuides = contextBodies.map((body) => ({
    key: body.key,
    points: orbitGuide(body.key, renderedAt)
      .map((point) => presentationPosition(point))
      .map(project),
  }));

  // Fit everything the figure draws — the primary orbit, the faint context
  // orbits and the Sun — into the plate. The Sun case has no primary guide,
  // so the context orbits carry the fit; without them the bounds collapse to
  // the Sun point and the scale explodes.
  const fitPoints = [
    ...primaryGuide,
    ...contextGuides.flatMap((guide) => guide.points),
    { x: 0, y: 0 },
  ];
  const minX = Math.min(...fitPoints.map((point) => point.x));
  const maxX = Math.max(...fitPoints.map((point) => point.x));
  const minY = Math.min(...fitPoints.map((point) => point.y));
  const maxY = Math.max(...fitPoints.map((point) => point.y));
  const scale = Math.min(
    (VIEW_W / 2 - PAD_X) / Math.max(1e-6, (maxX - minX) / 2),
    (VIEW_H / 2 - PAD_Y) / Math.max(1e-6, (maxY - minY) / 2),
  );
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const toScreen = (point: { x: number; y: number }) => ({
    x: VIEW_W / 2 + (point.x - cx) * scale,
    y: VIEW_H / 2 - (point.y - cy) * scale,
  });

  const sunScreen = toScreen({ x: 0, y: 0 });
  const positionWorld = isSun ? null : approximatePosition(bodyKey, renderedAt);
  const bodyScreen = positionWorld ? toScreen(project(presentationPosition(positionWorld))) : null;
  const distanceAu = positionWorld ? physicalDistanceAu(positionWorld) : null;

  const bodyName = locale === "vi" ? definition.nameVi : definition.nameEn;
  const copy =
    locale === "vi"
      ? {
          meta: isSun
            ? `${projectTitle} — Mặt Trời và các quỹ đạo hành tinh · tỉ lệ trình bày`
            : `${projectTitle} — ${bodyName} · ${distanceAu!.toFixed(2)} AU khỏi Mặt Trời`,
          caption:
            "Hình học quỹ đạo theo yếu tố Kepler trung bình, vẽ ở tỉ lệ trình bày của trang — không phải tỉ lệ thật.",
          aria: isSun
            ? `Sơ đồ các quỹ đạo hành tinh quanh Mặt Trời cho case study ${projectTitle}`
            : `Sơ đồ quỹ đạo của ${bodyName} quanh Mặt Trời cho case study ${projectTitle}`,
        }
      : {
          meta: isSun
            ? `${projectTitle} — the Sun and the planetary orbits · presentation scale`
            : `${projectTitle} — ${bodyName} · ${distanceAu!.toFixed(2)} AU from the Sun`,
          caption:
            "Orbit geometry from mean Kepler elements, drawn at the site's presentation scale — not to scale.",
          aria: isSun
            ? `Diagram of the planetary orbits around the Sun for the ${projectTitle} case study`
            : `Diagram of ${bodyName}'s orbit around the Sun for the ${projectTitle} case study`,
        };

  const toPath = (points: { x: number; y: number }[]) =>
    points
      .map((point, index) => {
        const screen = toScreen(point);
        return `${index === 0 ? "M" : "L"}${screen.x.toFixed(1)},${screen.y.toFixed(1)}`;
      })
      .join(" ");

  return (
    <figure className="case-plate">
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        role="img"
        aria-label={copy.aria}
        preserveAspectRatio="xMidYMid meet"
      >
        <g aria-hidden="true" className="case-plate-guides">
          {contextGuides.map((guide) => (
            <path key={guide.key} d={toPath(guide.points)} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
        {primary ? (
          <path
            className="case-plate-orbit"
            d={toPath(primaryGuide)}
            aria-hidden="true"
            vectorEffect="non-scaling-stroke"
          />
        ) : null}
        <circle
          className="case-plate-sun"
          cx={sunScreen.x}
          cy={sunScreen.y}
          r={4.5}
          aria-hidden="true"
        />
        {bodyScreen && positionWorld ? (
          <g aria-hidden="true">
            <line
              className="case-plate-vector"
              x1={sunScreen.x}
              y1={sunScreen.y}
              x2={bodyScreen.x}
              y2={bodyScreen.y}
              vectorEffect="non-scaling-stroke"
            />
            <circle className="case-plate-body" cx={bodyScreen.x} cy={bodyScreen.y} r={5} />
          </g>
        ) : null}
      </svg>
      <figcaption>
        <strong>{copy.meta}</strong>
        <span>{copy.caption}</span>
      </figcaption>
    </figure>
  );
}

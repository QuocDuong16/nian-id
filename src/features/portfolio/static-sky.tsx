import type { BodyKey } from "@/db/schema";
import { interpolateBodies } from "@/features/universe/ephemeris/interpolate";
import { bodies } from "@/features/universe/scene/bodies";
import {
  approximatePosition,
  orbitGuide,
  presentationPosition,
} from "@/features/universe/scene/orbital";
import type { Locale } from "@/lib/locales";
import type { PublicEphemerisSample, PublicProject } from "@/features/portfolio/types";

/**
 * Server-rendered orbital plate shown while the Babylon scene boots and
 * whenever WebGL cannot run. It is an orthographic approximation of the
 * scene's reset camera drawn with the same presentation-scale math, so the
 * first paint already shows the sky and the project links stay reachable
 * without JavaScript. Geometry is presentation-scale, never scientific.
 */

const VIEW_W = 1440;
const VIEW_H = 836;
const ALPHA = -Math.PI / 2.5;
const BETA = Math.PI / 3.1;
// 244 (not 230) keeps Saturn's worst-epoch orbit extreme inside the viewBox:
// the outermost body otherwise projects its label past the plate edge and
// the glyph is cut mid-stroke at 1440x900.
const RADIUS = 244;
const FOV = 0.8;
const SCALE = VIEW_H / (2 * RADIUS * Math.tan(FOV / 2));

// Mirror of the design-token body colours (globals.css) used for data marks.
const MARK_COLOR: Partial<Record<BodyKey, string>> = {
  sun: "#f6b84c",
  earth: "#4e89bb",
  mars: "#ad5837",
  jupiter: "#b99571",
  saturn: "#c4aa6b",
};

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

function toScreen(world: number[]) {
  return {
    x: VIEW_W / 2 + dot(world, X_AXIS) * SCALE,
    y: VIEW_H / 2 - dot(world, Y_AXIS) * SCALE,
  };
}

type StaticSkyProps = {
  locale: Locale;
  projects: PublicProject[];
  samples: PublicEphemerisSample[];
  renderedAt: number;
};

export function StaticSky({ locale, projects, samples, renderedAt }: StaticSkyProps) {
  const mapped = projects.filter((project): project is PublicProject & { bodyKey: BodyKey } =>
    Boolean(project.bodyKey),
  );
  if (mapped.length === 0) return null;

  const live = interpolateBodies(samples, renderedAt);
  const worldPositionOf = (bodyKey: BodyKey): number[] | null => {
    let raw = live.get(bodyKey) ?? approximatePosition(bodyKey, renderedAt);
    if (!raw && (bodyKey === "ceres" || bodyKey === "pluto")) {
      const radius = bodyKey === "ceres" ? 2.77 : 39.48;
      const speed = bodyKey === "ceres" ? 1682 : 90_400;
      const angle = renderedAt / 86_400_000 / speed;
      raw = [Math.cos(angle) * radius, 0, Math.sin(angle) * radius];
    }
    return raw ? presentationPosition(raw) : null;
  };

  const nameOf = (bodyKey: BodyKey) => {
    const definition = bodies.find((body) => body.key === bodyKey);
    return definition ? (locale === "vi" ? definition.nameVi : definition.nameEn) : bodyKey;
  };

  const markers = mapped.flatMap((project) => {
    if (!project.bodyKey) return [];
    const world = worldPositionOf(project.bodyKey);
    if (!world) return [];
    return [{ project, bodyKey: project.bodyKey, screen: toScreen(world) }];
  });
  if (markers.length === 0) return null;

  const sunScreen = toScreen([0, 0, 0]);

  return (
    <svg
      className="static-sky"
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      preserveAspectRatio="xMidYMid slice"
      role="group"
      aria-label={
        locale === "vi"
          ? "Bản đồ quỹ đạo tĩnh của Hệ Mặt Trời"
          : "Static orbital map of the Solar System"
      }
    >
      <g aria-hidden="true">
        {markers.map(({ project, bodyKey }) => {
          const guide = orbitGuide(bodyKey, renderedAt);
          if (guide.length === 0) return null;
          const points = guide
            .map((point) => presentationPosition(point))
            .map((world) => toScreen(world))
            .map((screen) => `${screen.x.toFixed(1)},${screen.y.toFixed(1)}`)
            .join(" ");
          return <polyline key={`orbit-${project.id}`} className="static-orbit" points={points} />;
        })}
        <circle className="static-sun" cx={sunScreen.x} cy={sunScreen.y} r={7} />
      </g>
      {markers.map(({ project, bodyKey, screen }) => {
        // Outer bodies (Saturn at a far orbital angle) project past the viewBox,
        // and an unclamped label is cut mid-glyph at the plate edge. The 40-unit
        // margin also clears the cover-crop of common height-dominant desktops
        // (e.g. 1512x982); the dot stays truthful and the legend carries the name.
        const estimatedHalfWidth = (project.title.length * 6.8 + 6) / 2;
        const textX = Math.min(
          Math.max(screen.x, estimatedHalfWidth + 40),
          VIEW_W - estimatedHalfWidth - 40,
        );
        const above = screen.y >= 34;
        return (
          <a
            key={project.id}
            className="static-marker"
            href={`/${locale}/work/${project.slug}`}
            aria-label={project.title}
          >
            <circle cx={screen.x} cy={screen.y} r={4.5} fill={MARK_COLOR[bodyKey] ?? "#f4f4f2"} />
            <text x={textX} y={above ? screen.y - 10 : screen.y + 20} textAnchor="middle">
              {project.title}
            </text>
            <title>{nameOf(bodyKey)}</title>
          </a>
        );
      })}
    </svg>
  );
}

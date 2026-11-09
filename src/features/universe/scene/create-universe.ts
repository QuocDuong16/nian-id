import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Engine } from "@babylonjs/core/Engines/engine";
import { PointerEventTypes } from "@babylonjs/core/Events/pointerEvents";
import { GlowLayer } from "@babylonjs/core/Layers/glowLayer";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { Light } from "@babylonjs/core/Lights/light";
import { PointLight } from "@babylonjs/core/Lights/pointLight";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Scalar } from "@babylonjs/core/Maths/math.scalar";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { FresnelParameters } from "@babylonjs/core/Materials/fresnelParameters";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { CreateLines } from "@babylonjs/core/Meshes/Builders/linesBuilder.pure";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder.pure";
import { CreateTorus } from "@babylonjs/core/Meshes/Builders/torusBuilder.pure";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { ParticleSystem } from "@babylonjs/core/Particles/particleSystem";
import { PointsCloudSystem } from "@babylonjs/core/Particles/pointsCloudSystem";
import { DefaultRenderingPipeline } from "@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline";
import { Scene } from "@babylonjs/core/scene";
import type { CloudPoint } from "@babylonjs/core/Particles/cloudPoint";
import type { Nullable } from "@babylonjs/core/types";
import type { BodyKey } from "@/db/schema";
import type { PublicEphemerisSample } from "@/features/portfolio/types";
import { interpolateBodies, type Vector3Tuple } from "@/features/universe/ephemeris/interpolate";
import { bodies, type BodyDefinition } from "./bodies";
import {
  approximatePosition,
  orbitGuide,
  physicalDistanceAu,
  portfolioDirectIntensity,
  presentationPosition,
  presentationRadius,
} from "./orbital";
import {
  axialRotationAngle,
  absoluteRotationAngle,
  createRotationClock,
  ROTATION_REFERENCE_EPOCH_MS,
  setRotationClockMode,
  type RotationMode,
} from "./rotation";

export type { RotationMode } from "./rotation";

export type UniverseMode = "solar" | "galaxy";

/** Time machine state: either tracking wall-clock time or a simulated epoch. */
export type TimelineState =
  { mode: "live" } | { mode: "timeline"; epochMs: number; playing: boolean; speed: number };

export type UniverseSafeArea = {
  left?: number;
  top?: number;
  right?: number;
  bottom?: number;
};

export type ProjectedBodyBounds = {
  /** Body centre, canvas CSS px. */
  cx: number;
  cy: number;
  /** Projected visual radius (half of the visual bounds), canvas CSS px. */
  radiusPx: number;
  /** Visual radius in world units (rings and corona included). */
  radiusWorld: number;
};

export type UniverseController = {
  focusBody: (bodyKey: BodyKey) => void;
  resetCamera: () => void;
  /** One gentle pull-back acknowledging the explore mode change. */
  exploreBeat: () => void;
  setSafeArea: (area: UniverseSafeArea) => void;
  setHotBody: (bodyKey: BodyKey | null) => void;
  getProjectedBodyBounds: (bodyKey: BodyKey) => ProjectedBodyBounds | null;
  setMode: (mode: UniverseMode) => void;
  setOrbits: (visible: boolean) => void;
  setLabels: (visible: boolean) => void;
  setAsteroids: (visible: boolean) => void;
  setRotationMode: (mode: RotationMode) => void;
  setTimelineState: (state: TimelineState) => void;
  dispose: () => void;
};

type UniverseQuality = "low" | "high";

type AtmosphereProfile = {
  color: string;
  alpha: number;
  rimPower: number;
};

const ATMOSPHERE_PROFILES: Partial<Record<BodyKey, AtmosphereProfile>> = {
  earth: { color: "#69b9ff", alpha: 0.42, rimPower: 3.2 },
  venus: { color: "#f2c684", alpha: 0.32, rimPower: 2.8 },
  neptune: { color: "#4e7dff", alpha: 0.38, rimPower: 3.4 },
};

const EARTH_CLOUD_ROTATION_DAYS = 0.96;

type UniverseOptions = {
  canvas: HTMLCanvasElement;
  labelsRoot: HTMLDivElement;
  locale: "vi" | "en";
  samples: PublicEphemerisSample[];
  priorityBodies?: BodyKey[];
  /** Project titles shown as sky labels instead of body names. */
  labelText?: Partial<Record<BodyKey, string>>;
  /** Reference epoch shared with the server-rendered static plate. */
  initialEpochMs?: number;
  onSelectBody: (bodyKey: BodyKey) => void;
  /**
   * Fired whenever the scene changes mode on its own initiative — focusBody
   * leaves the galaxy for a solar body — so the UI state can follow the sky.
   */
  onModeChange?: (mode: UniverseMode) => void;
  onReady: () => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
  onFlightSettled?: (durationMs: number) => void;
  onTimelineTick?: (epochMs: number) => void;
};

function hashSeed(value: string) {
  let hash = 2166136261;
  for (const character of value) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return hash >>> 0;
}

function randomGenerator(seed: number) {
  return () => {
    seed += 0x6d2b79f5;
    let value = seed;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture(
  scene: Scene,
  name: string,
  size: number,
  painter: (context: CanvasRenderingContext2D, size: number) => void,
) {
  const texture = new DynamicTexture(name, { width: size, height: size }, scene, false);
  painter(texture.getContext() as unknown as CanvasRenderingContext2D, size);
  texture.update(false);
  texture.wrapU = Texture.WRAP_ADDRESSMODE;
  texture.wrapV = Texture.CLAMP_ADDRESSMODE;
  return texture;
}

function bodyTexture(scene: Scene, body: BodyDefinition, quality: UniverseQuality) {
  const random = randomGenerator(hashSeed(body.key));
  return makeTexture(
    scene,
    `texture-${body.key}`,
    body.key === "sun" ? (quality === "low" ? 512 : 1024) : quality === "low" ? 256 : 512,
    (context, size) => {
      const gradient = context.createLinearGradient(0, 0, 0, size);
      if (body.key === "earth") {
        gradient.addColorStop(0, "#183c7c");
        gradient.addColorStop(0.5, "#2877bd");
        gradient.addColorStop(1, "#12386f");
      } else if (body.key === "sun") {
        gradient.addColorStop(0, "#fff4b1");
        gradient.addColorStop(0.35, "#ffc74f");
        gradient.addColorStop(1, "#8e260d");
      } else {
        gradient.addColorStop(0, body.color);
        gradient.addColorStop(1, Color3.FromHexString(body.color).scale(0.38).toHexString());
      }
      context.fillStyle = gradient;
      context.fillRect(0, 0, size, size);

      if (["jupiter", "saturn", "uranus", "neptune", "venus"].includes(body.key)) {
        context.globalAlpha = 0.2;
        for (let line = 0; line < 42; line += 1) {
          const y = random() * size;
          context.strokeStyle = line % 2 === 0 ? "#fff6d8" : "#2a1d2b";
          context.lineWidth = 1 + random() * 6;
          context.beginPath();
          context.moveTo(0, y);
          context.bezierCurveTo(size * 0.25, y - 18, size * 0.72, y + 20, size, y - 3);
          context.stroke();
        }
        context.globalAlpha = 1;
      } else {
        context.globalAlpha = body.key === "sun" ? 0.24 : 0.2;
        for (let dot = 0; dot < 750; dot += 1) {
          context.fillStyle = dot % 3 === 0 ? "#f4e7ce" : "#322d32";
          context.beginPath();
          context.arc(random() * size, random() * size, 0.5 + random() * 3.2, 0, Math.PI * 2);
          context.fill();
        }
        context.globalAlpha = 1;
      }

      if (body.key === "earth") {
        context.fillStyle = "#4e8656";
        for (let land = 0; land < 28; land += 1) {
          context.beginPath();
          context.ellipse(
            random() * size,
            random() * size,
            12 + random() * 55,
            5 + random() * 25,
            random(),
            0,
            Math.PI * 2,
          );
          context.fill();
        }
      }
    },
  );
}

function bodyNormalTexture(scene: Scene, body: BodyDefinition, quality: UniverseQuality) {
  const random = randomGenerator(hashSeed(`${body.key}-normal`));
  return makeTexture(
    scene,
    `normal-${body.key}`,
    quality === "low" ? 128 : 256,
    (context, size) => {
      context.fillStyle = "rgb(128, 128, 255)";
      context.fillRect(0, 0, size, size);
      context.globalAlpha = 0.38;

      if (["jupiter", "saturn", "uranus", "neptune", "venus"].includes(body.key)) {
        for (let band = 0; band < 48; band += 1) {
          const y = random() * size;
          const green = 118 + Math.round(random() * 22);
          context.strokeStyle = `rgb(128, ${green}, 252)`;
          context.lineWidth = 0.5 + random() * 2.5;
          context.beginPath();
          context.moveTo(0, y);
          context.bezierCurveTo(size * 0.3, y - 3, size * 0.7, y + 4, size, y);
          context.stroke();
        }
      } else {
        const features = quality === "low" ? 280 : 520;
        for (let feature = 0; feature < features; feature += 1) {
          const red = 116 + Math.round(random() * 24);
          const green = 116 + Math.round(random() * 24);
          context.fillStyle = `rgb(${red}, ${green}, 250)`;
          context.beginPath();
          context.arc(random() * size, random() * size, 0.5 + random() * 2.2, 0, Math.PI * 2);
          context.fill();
        }
      }
      context.globalAlpha = 1;
    },
  );
}

function cloudTexture(scene: Scene, quality: UniverseQuality) {
  const random = randomGenerator(hashSeed("earth-clouds"));
  const texture = makeTexture(
    scene,
    "texture-earth-clouds",
    quality === "low" ? 256 : 512,
    (context, size) => {
      context.clearRect(0, 0, size, size);
      const cloudCount = quality === "low" ? 90 : 180;
      for (let cloud = 0; cloud < cloudCount; cloud += 1) {
        const alpha = 0.08 + random() * 0.2;
        context.fillStyle = `rgba(245, 250, 255, ${alpha})`;
        context.beginPath();
        context.ellipse(
          random() * size,
          random() * size,
          8 + random() * 34,
          2 + random() * 9,
          (random() - 0.5) * 0.45,
          0,
          Math.PI * 2,
        );
        context.fill();
      }
    },
  );
  texture.hasAlpha = true;
  return texture;
}

function bodyMaterial(scene: Scene, body: BodyDefinition, quality: UniverseQuality) {
  const material = new PBRMaterial(`material-${body.key}`, scene);
  material.albedoTexture = bodyTexture(scene, body, quality);
  const isGasOrIce = ["jupiter", "saturn", "uranus", "neptune"].includes(body.key);
  material.roughness = body.key === "earth" ? 0.58 : isGasOrIce ? 0.7 : 0.86;
  material.metallic = 0;
  material.specularIntensity = body.key === "earth" ? 0.68 : isGasOrIce ? 0.46 : 0.32;
  material.directIntensity = 1;
  if (body.key !== "sun") {
    material.bumpTexture = bodyNormalTexture(scene, body, quality);
    material.bumpTexture.gammaSpace = false;
    material.bumpTexture.level = body.key === "earth" ? 0.34 : isGasOrIce ? 0.18 : 0.42;
  }
  if (body.key === "sun") {
    material.emissiveTexture = material.albedoTexture;
    material.emissiveColor = new Color3(1, 0.63, 0.2);
    material.emissiveIntensity = 2.1;
  }
  return material;
}

function ringTexture(scene: Scene, body: BodyDefinition) {
  const random = randomGenerator(hashSeed(`${body.key}-rings`));
  const texture = makeTexture(scene, `texture-${body.key}-rings`, 512, (context, size) => {
    const gradient = context.createLinearGradient(0, 0, 0, size);
    gradient.addColorStop(0, "#3b3328");
    gradient.addColorStop(0.28, body.color);
    gradient.addColorStop(0.52, "#f0dfb7");
    gradient.addColorStop(0.78, body.color);
    gradient.addColorStop(1, "#29241e");
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);

    context.globalAlpha = body.key === "saturn" ? 0.22 : 0.12;
    for (let band = 0; band < 54; band += 1) {
      const x = random() * size;
      context.fillStyle = band % 3 === 0 ? "#fff7df" : "#211c18";
      context.fillRect(x, 0, 0.5 + random() * 4, size);
    }
    context.globalAlpha = 1;
  });
  texture.uScale = 4;
  return texture;
}

function vector3(tuple: Vector3Tuple) {
  return new Vector3(tuple[0], tuple[1], tuple[2]);
}

export async function createUniverse(options: UniverseOptions): Promise<UniverseController> {
  const quality: UniverseQuality =
    window.innerWidth < 720 || navigator.hardwareConcurrency <= 4 ? "low" : "high";
  const systemRadius = () => {
    const aspect = options.canvas.clientWidth / Math.max(1, options.canvas.clientHeight);
    if (aspect > 2.4) return 320;
    if (aspect > 1.8) return 270;
    return 230;
  };
  const priorityBodies = new Set(options.priorityBodies ?? []);
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduceMotion = motionQuery.matches;
  const ambientEpochMs = options.initialEpochMs ?? Date.now();
  const onMotionPreference = (event: MediaQueryListEvent) => {
    reduceMotion = event.matches;
    options.canvas.dataset.reducedMotion = String(reduceMotion);
  };
  options.canvas.dataset.reducedMotion = String(reduceMotion);
  motionQuery.addEventListener("change", onMotionPreference);

  // Worst-case presentation-space orbit extreme across the mapped project
  // bodies — the same "outermost orbit must fit" rule the static plate solves
  // with RADIUS 244. Computed once: the presentation scale never changes at
  // runtime, so the largest displayed distance over each full orbit guide is
  // the worst epoch by construction.
  let priorityOrbitExtreme = 0;
  for (const body of bodies) {
    if (body.key === "sun" || !priorityBodies.has(body.key)) continue;
    for (const point of orbitGuide(body.key, ambientEpochMs)) {
      priorityOrbitExtreme = Math.max(
        priorityOrbitExtreme,
        physicalDistanceAu(presentationPosition(point)),
      );
    }
  }

  const engine = new Engine(options.canvas, true, {
    antialias: true,
    stencil: true,
    preserveDrawingBuffer: false,
    powerPreference: "high-performance",
  });
  engine.setHardwareScalingLevel(
    Math.max(1, Math.min(quality === "low" ? 2 : 1.6, window.devicePixelRatio / 1.15)),
  );

  // Babylon owns WebGL context loss/restore (it re-creates the GL context and
  // scene resources); the atlas only surfaces the state so the static plate
  // can take over and hand back when the context returns.
  const contextLostObserver = engine.onContextLostObservable.add(() => {
    options.onContextLost?.();
  });
  const contextRestoredObserver = engine.onContextRestoredObservable.add(() => {
    options.onContextRestored?.();
  });

  const scene = new Scene(engine);
  scene.clearColor = new Color4(0, 0, 0, 1);
  scene.ambientColor = new Color3(0.015, 0.02, 0.035);
  scene.imageProcessingConfiguration.toneMappingEnabled = true;
  scene.imageProcessingConfiguration.exposure = 1.18;
  scene.imageProcessingConfiguration.contrast = 1.12;

  const camera = new ArcRotateCamera(
    "camera",
    -Math.PI / 2.5,
    Math.PI / 3.1,
    systemRadius(),
    Vector3.Zero(),
    scene,
  );
  camera.attachControl(options.canvas, true);
  options.canvas.tabIndex = -1;
  camera.lowerRadiusLimit = 3;
  camera.upperRadiusLimit = 650;
  camera.wheelDeltaPercentage = 0.02;
  camera.pinchDeltaPercentage = 0.01;
  camera.inertia = 0.82;
  camera.panningSensibility = 70;
  camera.minZ = 0.05;
  camera.maxZ = 5000;

  // Compose the system right/down so the hero copy owns the upper-left field.
  // The offset is derived from the settled radius, so the composed view always
  // shifts by the same screen pixels no matter which radius the camera flew
  // in from.
  const systemScreenOffset = (radius = camera.radius) => {
    const width = options.canvas.clientWidth || 1;
    const height = options.canvas.clientHeight || 1;
    const worldPerPixel = (2 * radius * Math.tan(camera.fov / 2)) / height;
    return {
      x: Math.min(130, width * 0.07) * worldPerPixel,
      y: -Math.min(72, height * 0.068) * worldPerPixel,
    };
  };

  /**
   * Radius of the composed reset view: far enough that the outermost mapped
   * body — its worst-case orbit ellipse plus its own visual bounds (rings
   * included) — stays inside the viewport once the hero offset and the
   * sky-label margin are respected — the live counterpart of the static
   * plate's RADIUS 244. Desktop contract only: below 900px the sky is an
   * intentionally cropped strip, exactly like the static plate's `slice`.
   */
  const resetFramingRadius = () => {
    const base = systemRadius();
    const width = options.canvas.clientWidth || 1;
    if (width < 900 || priorityOrbitExtreme <= 0) return base;
    const height = options.canvas.clientHeight || 1;
    const offsetX = Math.min(130, width * 0.07);
    const offsetY = Math.min(72, height * 0.068);
    const verticalSquash = Math.abs(Math.cos(Math.PI / 3.1));
    // Horizontal budget keeps a 16px pad past the body's visual edge; the
    // vertical budget reserves ~56px for the sky label riding above the
    // outermost dot plus breathing room at the frame edge.
    const availablePx = Math.min(
      width / 2 - offsetX - 16,
      (height / 2 - offsetY - 56) / verticalSquash,
    );
    if (availablePx <= 0) return base;
    const worldExtent = priorityOrbitExtreme + priorityVisualExtreme;
    const required = (worldExtent * (height / 2)) / (availablePx * Math.tan(camera.fov / 2));
    return Scalar.Clamp(Math.max(base, required), base, camera.upperRadiusLimit ?? 650);
  };

  const sunLight = new PointLight("sun-light", Vector3.Zero(), scene);
  sunLight.intensity = 2.2;
  sunLight.diffuse = new Color3(1, 0.82, 0.55);
  sunLight.specular = new Color3(1, 0.9, 0.7);
  sunLight.falloffType = Light.FALLOFF_STANDARD;
  sunLight.range = 10_000;
  sunLight.shadowMinZ = 0.1;
  sunLight.shadowMaxZ = 320;

  const fillLight = new HemisphericLight("space-fill", new Vector3(0, 1, 0), scene);
  fillLight.intensity = 0.045;
  fillLight.diffuse = new Color3(0.25, 0.35, 0.6);
  fillLight.groundColor = new Color3(0.02, 0.02, 0.04);

  const glow = new GlowLayer("glow", scene, { blurKernelSize: quality === "low" ? 24 : 56 });
  glow.intensity = quality === "low" ? 0.64 : 0.82;
  if (quality === "high") {
    const pipeline = new DefaultRenderingPipeline("universe-pipeline", true, scene, [camera]);
    pipeline.bloomEnabled = true;
    pipeline.bloomThreshold = 0.78;
    pipeline.bloomWeight = 0.24;
    pipeline.bloomKernel = 48;
    pipeline.bloomScale = 0.5;
    pipeline.fxaaEnabled = false;
    pipeline.samples = 1;
  }
  const solarRoot = new TransformNode("solar-root", scene);
  const galaxyRoot = new TransformNode("galaxy-root", scene);
  galaxyRoot.setEnabled(false);

  const meshes = new Map<BodyKey, Mesh>();
  const tiltNodes = new Map<BodyKey, TransformNode>();
  const orbitAnchors = new Map<BodyKey, TransformNode>();
  const spinNodes = new Map<BodyKey, TransformNode>();
  const bodyMaterials = new Map<BodyKey, PBRMaterial>();
  const atmosphereMaterials = new Map<BodyKey, { material: StandardMaterial; baseColor: Color3 }>();
  const ringMeshes = new Map<BodyKey, Mesh>();
  let earthCloudSpinNode: TransformNode | null = null;
  const movingRingTextures: Array<{ texture: DynamicTexture; speed: number }> = [];
  const labelElements = new Map<BodyKey, HTMLDivElement>();
  const labelSizes = new Map<BodyKey, { width: number; height: number }>();
  // Declared before the bodies loop: the framing pass measures mapped-body
  // visual bounds right after the meshes exist, before this point in source.
  const boundsRadiusCache = new Map<BodyKey, number>();
  const orbitLines: Mesh[] = [];
  let asteroidMesh: Nullable<Mesh> = null;
  let mode: UniverseMode = "solar";
  let labelsVisible = true;
  let rotationClock = createRotationClock(ambientEpochMs);
  let timelineState: TimelineState = { mode: "live" };
  let simEpochMs = ambientEpochMs;
  let lastTimelineEmit = 0;
  let hotBodyKey: BodyKey | null = null;
  let selectedBodyKey: BodyKey | null = null;
  let safeArea: Required<UniverseSafeArea> = { left: 0, top: 0, right: 0, bottom: 0 };
  // Ephemeris interpolation is only trustworthy inside the synced window;
  // outside it the Keplerian fallback keeps the time machine moving.
  const sampleWindow = options.samples.length
    ? options.samples.reduce(
        (window, sample) => ({
          min: Math.min(window.min, sample.epochMs),
          max: Math.max(window.max, sample.epochMs),
        }),
        { min: Number.POSITIVE_INFINITY, max: Number.NEGATIVE_INFINITY },
      )
    : null;

  options.labelsRoot.replaceChildren();

  for (const body of bodies) {
    const orbitAnchor = new TransformNode(`${body.key}-orbit-anchor`, scene);
    orbitAnchor.parent = solarRoot;
    orbitAnchors.set(body.key, orbitAnchor);

    const tiltNode = new TransformNode(`${body.key}-tilt`, scene);
    tiltNode.parent = orbitAnchor;
    tiltNode.rotation.z = (body.tiltDegrees * Math.PI) / 180;
    tiltNodes.set(body.key, tiltNode);

    const spinNode = new TransformNode(`${body.key}-spin`, scene);
    spinNode.parent = tiltNode;
    spinNodes.set(body.key, spinNode);

    const mesh = CreateSphere(
      body.nameEn,
      {
        diameter: 2,
        segments: quality === "low" ? 28 : body.key === "sun" ? 64 : 48,
      },
      scene,
    );
    mesh.parent = spinNode;
    mesh.scaling.setAll(presentationRadius(body.radiusKm, body.key));
    const material = bodyMaterial(scene, body, quality);
    mesh.material = material;
    mesh.metadata = { bodyKey: body.key };
    mesh.isPickable = true;
    meshes.set(body.key, mesh);
    bodyMaterials.set(body.key, material);
    if (body.key === "sun") glow.addIncludedOnlyMesh(mesh);

    const label = document.createElement("div");
    label.className = "scene-label";
    label.dataset.bodyKey = body.key;
    label.textContent =
      options.labelText?.[body.key] ?? (options.locale === "vi" ? body.nameVi : body.nameEn);
    options.labelsRoot.appendChild(label);
    labelElements.set(body.key, label);

    const atmosphereProfile = ATMOSPHERE_PROFILES[body.key];
    if (atmosphereProfile) {
      const atmosphere = CreateSphere(
        `${body.key}-atmosphere`,
        {
          diameter: 2.08,
          segments: quality === "low" ? 20 : 40,
        },
        scene,
      );
      atmosphere.parent = tiltNode;
      atmosphere.scaling.setAll(presentationRadius(body.radiusKm, body.key));
      const atmosphereMaterial = new StandardMaterial(`${body.key}-atmosphere-material`, scene);
      const atmosphereColor = Color3.FromHexString(atmosphereProfile.color);
      atmosphereMaterial.diffuseColor.copyFrom(atmosphereColor);
      atmosphereMaterial.specularColor = Color3.Black();
      atmosphereMaterial.alpha = atmosphereProfile.alpha;
      atmosphereMaterial.opacityFresnelParameters = new FresnelParameters({
        leftColor: Color3.White(),
        rightColor: Color3.Black(),
        bias: 0.015,
        power: atmosphereProfile.rimPower,
      });
      atmosphereMaterial.backFaceCulling = false;
      atmosphereMaterial.disableLighting = false;
      atmosphereMaterial.maxSimultaneousLights = 1;
      atmosphereMaterial.needDepthPrePass = true;
      atmosphere.material = atmosphereMaterial;
      atmosphere.isPickable = false;
      fillLight.excludedMeshes.push(atmosphere);
      atmosphereMaterials.set(body.key, {
        material: atmosphereMaterial,
        baseColor: atmosphereColor,
      });
    }

    if (body.key === "earth") {
      earthCloudSpinNode = new TransformNode("earth-cloud-spin", scene);
      earthCloudSpinNode.parent = tiltNode;
      const clouds = CreateSphere(
        "earth-clouds",
        {
          diameter: 2.035,
          segments: quality === "low" ? 22 : 44,
        },
        scene,
      );
      clouds.parent = earthCloudSpinNode;
      clouds.scaling.setAll(presentationRadius(body.radiusKm, body.key));
      const cloudMaterial = new StandardMaterial("earth-cloud-material", scene);
      cloudMaterial.diffuseTexture = cloudTexture(scene, quality);
      cloudMaterial.useAlphaFromDiffuseTexture = true;
      cloudMaterial.diffuseColor = new Color3(0.92, 0.97, 1);
      cloudMaterial.specularColor = new Color3(0.2, 0.25, 0.3);
      cloudMaterial.specularPower = 64;
      cloudMaterial.alpha = 0.72;
      cloudMaterial.needDepthPrePass = true;
      clouds.material = cloudMaterial;
      clouds.isPickable = false;
    }

    if (body.key === "saturn" || body.key === "uranus") {
      const ring = CreateTorus(
        `${body.key}-rings`,
        {
          diameter: body.key === "saturn" ? 4.7 : 3.8,
          thickness: body.key === "saturn" ? 0.65 : 0.18,
          tessellation: quality === "low" ? 72 : 128,
        },
        scene,
      );
      ring.parent = tiltNode;
      ring.scaling.setAll(presentationRadius(body.radiusKm, body.key));
      ring.rotation.x = Math.PI / 2;
      const ringMaterial = new StandardMaterial(`${body.key}-rings-material`, scene);
      ringMaterial.diffuseColor = Color3.FromHexString(body.color).scale(0.8);
      ringMaterial.emissiveColor = Color3.FromHexString(body.color).scale(0.025);
      ringMaterial.specularColor = Color3.FromHexString(body.color).scale(0.18);
      ringMaterial.alpha = body.key === "saturn" ? 0.62 : 0.34;
      const movingTexture = ringTexture(scene, body);
      ringMaterial.diffuseTexture = movingTexture;
      movingRingTextures.push({
        texture: movingTexture,
        speed: body.key === "saturn" ? 0.0035 : 0.002,
      });
      ring.material = ringMaterial;
      ring.isPickable = false;
      ringMeshes.set(body.key, ring);
    }

    if (body.elements) {
      const points = orbitGuide(body.key, Date.now()).map((point) =>
        vector3(presentationPosition(point)),
      );
      const line = CreateLines(`orbit-${body.key}`, { points }, scene);
      line.parent = solarRoot;
      line.color = Color3.FromHexString(body.color).scale(0.55);
      line.alpha = 0.25;
      line.isPickable = false;
      orbitLines.push(line);
    }
  }

  const sun = meshes.get("sun");
  if (sun) {
    const corona = CreateSphere(
      "sun-corona",
      {
        diameter: 2.34,
        segments: quality === "low" ? 28 : 56,
      },
      scene,
    );
    corona.parent = spinNodes.get("sun") ?? null;
    corona.scaling.setAll(presentationRadius(695700, "sun"));
    const coronaMaterial = new StandardMaterial("sun-corona-material", scene);
    coronaMaterial.emissiveColor = new Color3(1, 0.42, 0.08);
    coronaMaterial.alpha = quality === "low" ? 0.08 : 0.12;
    coronaMaterial.opacityFresnelParameters = new FresnelParameters({
      leftColor: Color3.White(),
      rightColor: Color3.Black(),
      bias: 0.04,
      power: 2.2,
    });
    coronaMaterial.disableLighting = true;
    coronaMaterial.backFaceCulling = false;
    coronaMaterial.needDepthPrePass = true;
    corona.material = coronaMaterial;
    corona.isPickable = false;
    glow.addIncludedOnlyMesh(corona);

    const particleTexture = makeTexture(scene, "particle-glow", 64, (context, size) => {
      const gradient = context.createRadialGradient(
        size / 2,
        size / 2,
        0,
        size / 2,
        size / 2,
        size / 2,
      );
      gradient.addColorStop(0, "rgba(255,255,220,1)");
      gradient.addColorStop(0.22, "rgba(255,190,70,.8)");
      gradient.addColorStop(1, "rgba(255,80,0,0)");
      context.fillStyle = gradient;
      context.fillRect(0, 0, size, size);
    });
    const particles = new ParticleSystem("solar-flares", quality === "low" ? 350 : 900, scene);
    particles.particleTexture = particleTexture;
    particles.emitter = sun;
    particles.minEmitBox = new Vector3(-0.5, -0.5, -0.5);
    particles.maxEmitBox = new Vector3(0.5, 0.5, 0.5);
    particles.color1 = new Color4(1, 0.55, 0.12, 0.35);
    particles.color2 = new Color4(1, 0.9, 0.45, 0.18);
    particles.minSize = 0.08;
    particles.maxSize = 0.34;
    particles.minLifeTime = 0.4;
    particles.maxLifeTime = 1.5;
    particles.emitRate = quality === "low" ? 60 : 130;
    particles.blendMode = ParticleSystem.BLENDMODE_ADD;
    particles.direction1 = new Vector3(-1, -1, -1);
    particles.direction2 = new Vector3(1, 1, 1);
    particles.minEmitPower = 0.08;
    particles.maxEmitPower = 0.45;
    particles.start();
  }

  let shadowGenerator: ShadowGenerator | null = null;
  let selectedShadowCaster: Mesh | null = null;
  const persistentShadowCasters = new Set<Mesh>();
  if (quality === "high") {
    shadowGenerator = new ShadowGenerator(1024, sunLight);
    shadowGenerator.usePercentageCloserFiltering = true;
    shadowGenerator.filteringQuality = ShadowGenerator.QUALITY_MEDIUM;
    shadowGenerator.bias = 0.001;
    shadowGenerator.normalBias = 0.018;
    shadowGenerator.transparencyShadow = true;
    shadowGenerator.enableSoftTransparentShadow = true;

    for (const receiver of meshes.values()) receiver.receiveShadows = true;
    for (const receiver of ringMeshes.values()) receiver.receiveShadows = true;

    const moonCaster = meshes.get("moon");
    const saturnCaster = meshes.get("saturn");
    const saturnRingCaster = ringMeshes.get("saturn");
    for (const caster of [moonCaster, saturnCaster, saturnRingCaster]) {
      if (!caster) continue;
      persistentShadowCasters.add(caster);
      shadowGenerator.addShadowCaster(caster, false);
    }
  }

  function setSelectedShadowBody(bodyKey: BodyKey | null) {
    if (!shadowGenerator) return;
    if (selectedShadowCaster && !persistentShadowCasters.has(selectedShadowCaster)) {
      shadowGenerator.removeShadowCaster(selectedShadowCaster, false);
    }
    selectedShadowCaster = null;
    if (!bodyKey || bodyKey === "sun" || bodyKey === "solar-system-marker") return;
    const mesh = meshes.get(bodyKey);
    if (!mesh || persistentShadowCasters.has(mesh)) return;
    shadowGenerator.addShadowCaster(mesh, false);
    selectedShadowCaster = mesh;
  }

  // Visual extremes of the mapped bodies (mesh, rings included), measured
  // from the real hierarchy now that every mesh exists — then the first paint
  // gets the same composed framing a reset returns to.
  let priorityVisualExtreme = 0;
  for (const body of bodies) {
    if (body.key !== "sun" && priorityBodies.has(body.key)) {
      priorityVisualExtreme = Math.max(priorityVisualExtreme, bodyBoundsRadius(body.key));
    }
  }
  camera.radius = resetFramingRadius();
  const initialOffset = systemScreenOffset(camera.radius);
  camera.targetScreenOffset.set(initialOffset.x, initialOffset.y);

  const random = randomGenerator(20260720);
  const starfield = new PointsCloudSystem("starfield", 1, scene);
  starfield.addPoints(quality === "low" ? 3500 : 7500, (point: CloudPoint) => {
    const radius = 700 + random() * 1200;
    const y = random() * 2 - 1;
    const angle = random() * Math.PI * 2;
    const planeRadius = Math.sqrt(1 - y * y);
    point.position = new Vector3(
      radius * planeRadius * Math.cos(angle),
      radius * y,
      radius * planeRadius * Math.sin(angle),
    );
    point.color = new Color4(0.75 + random() * 0.25, 0.8 + random() * 0.2, 1, 0.82);
  });
  const starMesh = await starfield.buildMeshAsync();
  starMesh.alwaysSelectAsActiveMesh = true;
  starMesh.isPickable = false;
  const starMaterial = new StandardMaterial("starfield-material", scene);
  starMaterial.disableLighting = true;
  starMaterial.emissiveColor = Color3.White();
  starMaterial.pointsCloud = true;
  starMaterial.pointSize = quality === "low" ? 1.4 : 1.8;
  starMesh.material = starMaterial;

  const asteroidCloud = new PointsCloudSystem("asteroids", 1, scene);
  asteroidCloud.addPoints(quality === "low" ? 2200 : 4200, (point: CloudPoint) => {
    const au = 2.15 + random() * 1.1;
    const angle = random() * Math.PI * 2;
    const distance = presentationPosition([au, 0, 0])[0];
    point.position = new Vector3(
      Math.cos(angle) * distance,
      (random() - 0.5) * 2.6,
      Math.sin(angle) * distance,
    );
    point.color = new Color4(0.55, 0.5, 0.45, 0.65);
  });
  asteroidMesh = await asteroidCloud.buildMeshAsync();
  asteroidMesh.parent = solarRoot;
  asteroidMesh.isPickable = false;
  const asteroidMaterial = new StandardMaterial("asteroids-material", scene);
  asteroidMaterial.disableLighting = true;
  asteroidMaterial.pointsCloud = true;
  asteroidMaterial.pointSize = 1.35;
  asteroidMesh.material = asteroidMaterial;

  const galaxyCloud = new PointsCloudSystem("milky-way", 1, scene);
  const arms = 4;
  galaxyCloud.addPoints(quality === "low" ? 12000 : 26000, (point: CloudPoint, index: number) => {
    const isCore = index < (quality === "low" ? 2200 : 5200);
    if (isCore) {
      const radius = Math.pow(random(), 1.8) * 48;
      const angle = random() * Math.PI * 2;
      point.position = new Vector3(
        Math.cos(angle) * radius,
        (random() - 0.5) * 12,
        Math.sin(angle) * radius,
      );
      point.color = new Color4(1, 0.78, 0.48, 0.8);
      return;
    }
    const arm = index % arms;
    const radius = 18 + Math.pow(random(), 0.72) * 148;
    const angle = (arm * Math.PI * 2) / arms + radius * 0.035 + (random() - 0.5) * 0.42;
    const spread = 2.4 + radius * 0.018;
    point.position = new Vector3(
      Math.cos(angle) * radius + (random() - 0.5) * spread,
      (random() - 0.5) * (1.8 + radius * 0.018),
      Math.sin(angle) * radius + (random() - 0.5) * spread,
    );
    point.color =
      random() < 0.18 ? new Color4(0.45, 0.65, 1, 0.78) : new Color4(1, 0.86, 0.7, 0.72);
  });
  const galaxyMesh = await galaxyCloud.buildMeshAsync();
  galaxyMesh.parent = galaxyRoot;
  galaxyMesh.rotation.z = (-8 * Math.PI) / 180;
  galaxyMesh.isPickable = false;
  galaxyMesh.alwaysSelectAsActiveMesh = true;
  const galaxyMaterial = new StandardMaterial("galaxy-material", scene);
  galaxyMaterial.disableLighting = true;
  galaxyMaterial.emissiveColor = Color3.White();
  galaxyMaterial.pointsCloud = true;
  galaxyMaterial.pointSize = quality === "low" ? 1.7 : 2.1;
  galaxyMesh.material = galaxyMaterial;

  const marker = CreateSphere("solar-system-marker", { diameter: 2.1, segments: 24 }, scene);
  marker.parent = galaxyRoot;
  marker.position.set(Math.cos(5.675) * 105, 1.2, Math.sin(5.675) * 105);
  marker.metadata = { bodyKey: "solar-system-marker" satisfies BodyKey };
  const markerMaterial = new StandardMaterial("solar-marker-material", scene);
  markerMaterial.emissiveColor = new Color3(0.2, 0.9, 1);
  markerMaterial.disableLighting = true;
  marker.material = markerMaterial;
  glow.addIncludedOnlyMesh(marker);
  meshes.set("solar-system-marker", marker);

  const markerLabel = document.createElement("div");
  markerLabel.className = "scene-label";
  markerLabel.textContent =
    options.locale === "vi" ? "Hệ Mặt Trời · Nhánh Orion" : "Solar System · Orion Spur";
  markerLabel.style.display = "none";
  options.labelsRoot.appendChild(markerLabel);
  labelElements.set("solar-system-marker", markerLabel);

  function updateBodyDirectLight(bodyKey: BodyKey, distanceAu: number) {
    const directIntensity = portfolioDirectIntensity(distanceAu);
    const material = bodyMaterials.get(bodyKey);
    if (material && bodyKey !== "sun") material.directIntensity = directIntensity;

    const atmosphere = atmosphereMaterials.get(bodyKey);
    if (atmosphere) {
      const atmosphereScale = Scalar.Clamp(Math.sqrt(directIntensity), 0.4, 1.4);
      atmosphere.material.diffuseColor.copyFromFloats(
        atmosphere.baseColor.r * atmosphereScale,
        atmosphere.baseColor.g * atmosphereScale,
        atmosphere.baseColor.b * atmosphereScale,
      );
    }
  }

  function updatePositions(epochMs: number) {
    const withinWindow =
      sampleWindow !== null && epochMs >= sampleWindow.min && epochMs <= sampleWindow.max;
    const live = withinWindow
      ? interpolateBodies(options.samples, epochMs)
      : new Map<BodyKey, Vector3Tuple>();
    const heliocentricPositions = new Map<BodyKey, Vector3Tuple>();
    for (const body of bodies) {
      if (body.key === "moon") continue;
      let raw = live.get(body.key) ?? approximatePosition(body.key, epochMs);
      if (!raw && (body.key === "ceres" || body.key === "pluto")) {
        const radius = body.key === "ceres" ? 2.77 : 39.48;
        const speed = body.key === "ceres" ? 1682 : 90400;
        const angle = epochMs / 86_400_000 / speed;
        raw = [Math.cos(angle) * radius, 0, Math.sin(angle) * radius];
      }
      if (!raw) continue;
      heliocentricPositions.set(body.key, raw);
      const distanceAu = physicalDistanceAu(raw);
      orbitAnchors.get(body.key)?.position.copyFrom(vector3(presentationPosition(raw)));
      if (body.key !== "sun") updateBodyDirectLight(body.key, distanceAu);
    }

    const moonAnchor = orbitAnchors.get("moon");
    const earthAnchor = orbitAnchors.get("earth");
    const earthHeliocentric = heliocentricPositions.get("earth");
    if (moonAnchor && earthAnchor && earthHeliocentric) {
      const geocentric = live.get("moon");
      const direction = geocentric
        ? vector3(geocentric).normalize()
        : new Vector3(Math.cos(epochMs / 2_360_591_510), 0.08, Math.sin(epochMs / 2_360_591_510));
      moonAnchor.position.copyFrom(earthAnchor.position);
      moonAnchor.position.addInPlace(direction.scaleInPlace(5.7));
      const moonHeliocentric: Vector3Tuple = geocentric
        ? [
            earthHeliocentric[0] + geocentric[0],
            earthHeliocentric[1] + geocentric[1],
            earthHeliocentric[2] + geocentric[2],
          ]
        : earthHeliocentric;
      updateBodyDirectLight("moon", physicalDistanceAu(moonHeliocentric));
    }
  }

  let heroElement: HTMLElement | null = null;

  function updateLabels() {
    const renderWidth = engine.getRenderWidth();
    const renderHeight = engine.getRenderHeight();
    const viewport = camera.viewport.toGlobal(renderWidth, renderHeight);
    const cssScaleX = options.canvas.clientWidth / Math.max(1, renderWidth);
    const cssScaleY = options.canvas.clientHeight / Math.max(1, renderHeight);
    type PlacedRect = { left: number; top: number; right: number; bottom: number };
    const placed: PlacedRect[] = [];
    let heroBox: PlacedRect | null = null;
    // The hero is an editorial layer composed into the same upper-left field
    // the sky labels float over; while it is visible its box counts as
    // occupied so a label never sits on the headline at the reset view.
    if (labelsVisible) {
      if (!heroElement?.isConnected) {
        heroElement =
          options.labelsRoot.closest(".atlas-stage")?.querySelector<HTMLElement>(".hero") ?? null;
      }
      const hero = heroElement;
      if (hero && getComputedStyle(hero).opacity !== "0") {
        const stageRect = options.labelsRoot.getBoundingClientRect();
        const heroRect = hero.getBoundingClientRect();
        if (heroRect.width > 0 && heroRect.height > 0) {
          heroBox = {
            left: heroRect.left - stageRect.left,
            top: heroRect.top - stageRect.top,
            right: heroRect.right - stageRect.left,
            bottom: heroRect.bottom - stageRect.top,
          };
          placed.push(heroBox);
        }
      }
    }
    const entries = [...labelElements.entries()].sort(
      ([a], [b]) => Number(priorityBodies.has(b)) - Number(priorityBodies.has(a)),
    );
    for (const [bodyKey, element] of entries) {
      const mesh = meshes.get(bodyKey);
      if (!labelsVisible || !mesh?.isEnabled()) {
        element.style.opacity = "0";
        continue;
      }
      // The new atlas keeps the sky quiet: only project bodies carry labels.
      // The one exception is the galaxy marker — in galaxy mode it is the
      // "you are here" pin of the whole concept and earns its name.
      const isGalaxyMarker = bodyKey === "solar-system-marker" && mode === "galaxy";
      if (priorityBodies.size > 0 && !priorityBodies.has(bodyKey) && !isGalaxyMarker) {
        element.style.opacity = "0";
        continue;
      }
      const projected = Vector3.Project(
        mesh.getAbsolutePosition(),
        Matrix.Identity(),
        scene.getTransformMatrix(),
        viewport,
      );
      const inView =
        projected.z > 0 &&
        projected.z < 1 &&
        projected.x > 0 &&
        projected.x < renderWidth &&
        projected.y > 0 &&
        projected.y < renderHeight;
      let labelSize = labelSizes.get(bodyKey);
      if (!labelSize) {
        labelSize = {
          width: Math.max(36, element.offsetWidth),
          height: Math.max(16, element.offsetHeight),
        };
        labelSizes.set(bodyKey, labelSize);
      }
      const { width, height } = labelSize;
      const distanceToWorld = Vector3.Distance(camera.position, mesh.getAbsolutePosition());
      const projectedRadiusPx =
        (bodyBoundsRadius(bodyKey) / distanceToWorld / Math.tan(camera.fov / 2)) *
        (options.canvas.clientHeight / 2);
      const gap = Math.max(10, projectedRadiusPx * cssScaleY + 8);
      const fits = (left: number, top: number) => {
        const collides = placed.some(
          (rect) =>
            left < rect.right + 4 &&
            left + width + 4 > rect.left &&
            top < rect.bottom + 4 &&
            top + height + 4 > rect.top,
        );
        const outOfBounds =
          left < 0 ||
          top < 0 ||
          left + width > options.canvas.clientWidth ||
          top + height > options.canvas.clientHeight;
        return !collides && !outOfBounds;
      };
      // Above the dot first; when the hero box (or another label) occupies
      // that spot, flip below the dot, then nudge sideways past the hero's
      // edge, before giving up on the name — a named sky beats a quiet one at
      // laptop heights.
      let left = projected.x * cssScaleX - width / 2;
      let top = projected.y * cssScaleY - height - gap;
      if (!fits(left, top)) {
        const below = projected.y * cssScaleY + gap;
        if (fits(left, below)) top = below;
        else if (heroBox && fits(heroBox.right + 4, top)) left = heroBox.right + 4;
      }
      const visible = inView && fits(left, top);
      element.style.left = `${left}px`;
      element.style.top = `${top}px`;
      element.style.opacity = visible ? "1" : "0";
      element.classList.toggle("is-hot", hotBodyKey === bodyKey);
      if (visible) placed.push({ left, top, right: left + width, bottom: top + height });
    }
  }

  function usableRect() {
    const width = options.canvas.clientWidth || 1;
    const height = options.canvas.clientHeight || 1;
    const usableWidth = Math.max(1, width - safeArea.left - safeArea.right);
    const usableHeight = Math.max(1, height - safeArea.top - safeArea.bottom);
    return {
      width: usableWidth,
      height: usableHeight,
      cx: safeArea.left + usableWidth / 2,
      cy: safeArea.top + usableHeight / 2,
    };
  }

  /**
   * Visual radius of a body in world units: the largest half-extent of the
   * body's whole visual hierarchy (mesh, rings, corona, atmosphere) around
   * the body centre. Cached — the geometry never changes scale at runtime.
   */
  function bodyBoundsRadius(bodyKey: BodyKey): number {
    const cached = boundsRadiusCache.get(bodyKey);
    if (cached !== undefined) return cached;
    const mesh = meshes.get(bodyKey);
    const tilt = tiltNodes.get(bodyKey);
    if (!mesh || !tilt) return 1;
    const centre = mesh.getAbsolutePosition();
    const { min, max } = tilt.getHierarchyBoundingVectors();
    const radius = Math.max(
      1,
      Math.max(
        Math.abs(max.x - centre.x),
        Math.abs(min.x - centre.x),
        Math.abs(max.y - centre.y),
        Math.abs(min.y - centre.y),
        Math.abs(max.z - centre.z),
        Math.abs(min.z - centre.z),
      ),
    );
    boundsRadiusCache.set(bodyKey, radius);
    return radius;
  }

  type FlightTarget = {
    targetTo: Vector3;
    radiusTo: number;
    alphaTo: number;
    betaTo: number;
    offsetXTo: number;
    offsetYTo: number;
  };

  type CameraFlight = FlightTarget & {
    targetFrom: Vector3;
    radiusFrom: number;
    alphaFrom: number;
    betaFrom: number;
    offsetXFrom: number;
    offsetYFrom: number;
    start: number;
    duration: number;
  };

  let flight: CameraFlight | null = null;
  const scratchTarget = new Vector3();
  const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function startFlight(to: FlightTarget, duration: number) {
    flight = {
      ...to,
      targetFrom: camera.target.clone(),
      radiusFrom: camera.radius,
      alphaFrom: camera.alpha,
      betaFrom: camera.beta,
      offsetXFrom: camera.targetScreenOffset.x,
      offsetYFrom: camera.targetScreenOffset.y,
      start: performance.now(),
      duration: reduceMotion ? 0 : duration,
    };
    if (flight.duration <= 0) applyFlight(1);
  }

  function applyFlight(t: number) {
    if (!flight) return;
    const eased = easeInOutCubic(Scalar.Clamp(t, 0, 1));
    Vector3.LerpToRef(flight.targetFrom, flight.targetTo, eased, scratchTarget);
    camera.target.copyFrom(scratchTarget);
    camera.radius = Scalar.Lerp(flight.radiusFrom, flight.radiusTo, eased);
    camera.alpha = Scalar.Lerp(flight.alphaFrom, flight.alphaTo, eased);
    camera.beta = Scalar.Lerp(flight.betaFrom, flight.betaTo, eased);
    camera.targetScreenOffset.set(
      Scalar.Lerp(flight.offsetXFrom, flight.offsetXTo, eased),
      Scalar.Lerp(flight.offsetYFrom, flight.offsetYTo, eased),
    );
  }

  const cancelFlight = () => {
    flight = null;
  };

  /**
   * Frame a body inside the usable rectangle: the projected visual bounds land
   * on the usable centre at a diameter derived from the usable height, so a
   * folio can never cover the subject and every body gets its own distance.
   */
  function frameBody(bodyKey: BodyKey, duration: number) {
    const mesh = meshes.get(bodyKey);
    if (!mesh) return;
    const canvasWidth = options.canvas.clientWidth || 1;
    const canvasHeight = options.canvas.clientHeight || 1;
    const usable = usableRect();
    const targetDiameterPx = Scalar.Clamp(0.3 * Math.min(usable.width, usable.height), 190, 260);
    const boundsRadius = bodyBoundsRadius(bodyKey);
    const theta = (targetDiameterPx / canvasHeight) * camera.fov;
    const distance = Scalar.Clamp(
      boundsRadius / Math.tan(theta / 2),
      Math.max((camera.lowerRadiusLimit ?? 3) + 0.5, boundsRadius * 1.8),
      camera.upperRadiusLimit ?? 650,
    );
    const worldPerPixel = (2 * distance * Math.tan(camera.fov / 2)) / canvasHeight;
    startFlight(
      {
        targetTo: mesh.getAbsolutePosition().clone(),
        radiusTo: distance,
        alphaTo: camera.alpha,
        betaTo: Scalar.Clamp(camera.beta, 0.45, 1.35),
        offsetXTo: (usable.cx - canvasWidth / 2) * worldPerPixel,
        offsetYTo: -(usable.cy - canvasHeight / 2) * worldPerPixel,
      },
      duration,
    );
  }

  function focusBody(bodyKey: BodyKey) {
    if (mode === "galaxy" && bodyKey !== "solar-system-marker") setMode("solar");
    const mesh = meshes.get(bodyKey);
    if (!mesh) return;
    selectedBodyKey = bodyKey;
    setSelectedShadowBody(bodyKey);
    frameBody(bodyKey, 620);
  }

  function resetCamera() {
    selectedBodyKey = null;
    setSelectedShadowBody(null);
    if (mode === "galaxy") {
      startFlight(
        {
          targetTo: Vector3.Zero(),
          radiusTo: 310,
          alphaTo: -Math.PI / 2.35,
          betaTo: 0.62,
          offsetXTo: 0,
          offsetYTo: 0,
        },
        700,
      );
      return;
    }
    const radiusTo = resetFramingRadius();
    const composed = systemScreenOffset(radiusTo);
    startFlight(
      {
        targetTo: Vector3.Zero(),
        radiusTo,
        alphaTo: -Math.PI / 2.5,
        betaTo: Math.PI / 3.1,
        offsetXTo: composed.x,
        offsetYTo: composed.y,
      },
      700,
    );
  }

  /**
   * The explore entry beat: one gentle pull-back that makes the mode change
   * felt without stealing the selection flight's role. Like every flight,
   * reduced motion cuts it to a frame.
   */
  function exploreBeat() {
    if (mode !== "solar") return;
    startFlight(
      {
        targetTo: Vector3.Zero(),
        radiusTo: Math.min((camera.upperRadiusLimit ?? 650) - 1, resetFramingRadius() * 1.14),
        alphaTo: camera.alpha,
        betaTo: Scalar.Clamp(camera.beta, 0.45, 1.35),
        offsetXTo: camera.targetScreenOffset.x,
        offsetYTo: camera.targetScreenOffset.y,
      },
      560,
    );
  }

  function setMode(nextMode: UniverseMode) {
    mode = nextMode;
    solarRoot.setEnabled(mode === "solar");
    galaxyRoot.setEnabled(mode === "galaxy");
    for (const [bodyKey, label] of labelElements) {
      label.style.display =
        bodyKey === "solar-system-marker"
          ? mode === "galaxy"
            ? "block"
            : "none"
          : mode === "solar"
            ? "block"
            : "none";
    }
    options.onModeChange?.(mode);
    resetCamera();
  }

  scene.onPointerObservable.add((pointerInfo) => {
    if (pointerInfo.type !== PointerEventTypes.POINTERPICK) return;
    let mesh = pointerInfo.pickInfo?.pickedMesh;
    while (mesh && !mesh.metadata?.bodyKey) mesh = mesh.parent as Mesh | null;
    const bodyKey = mesh?.metadata?.bodyKey as BodyKey | undefined;
    if (!bodyKey) return;
    options.onSelectBody(bodyKey);
    focusBody(bodyKey);
  });

  updatePositions(reduceMotion ? ambientEpochMs : Date.now());
  if (document.fonts) void document.fonts.ready.then(() => labelSizes.clear());
  let lastFrame = performance.now();
  const render = () => {
    const nowFrame = performance.now();
    const nowUtcMs = reduceMotion ? ambientEpochMs : Date.now();
    const deltaSeconds = Math.min(0.05, (nowFrame - lastFrame) / 1000);
    lastFrame = nowFrame;
    let epochMs = nowUtcMs;
    if (timelineState.mode === "timeline") {
      if (timelineState.playing) {
        simEpochMs += deltaSeconds * 1000 * timelineState.speed;
      }
      epochMs = simEpochMs;
      if (nowFrame - lastTimelineEmit >= 200) {
        lastTimelineEmit = nowFrame;
        options.onTimelineTick?.(simEpochMs);
      }
    }
    updatePositions(epochMs);
    const timelineActive = timelineState.mode === "timeline";
    for (const body of bodies) {
      const spinNode = spinNodes.get(body.key);
      if (!spinNode) continue;
      spinNode.rotation.y = timelineActive
        ? absoluteRotationAngle(epochMs, body.rotationDays)
        : axialRotationAngle(nowUtcMs, body.rotationDays, rotationClock);
    }
    if (earthCloudSpinNode)
      earthCloudSpinNode.rotation.y = timelineActive
        ? absoluteRotationAngle(epochMs, EARTH_CLOUD_ROTATION_DAYS)
        : axialRotationAngle(nowUtcMs, EARTH_CLOUD_ROTATION_DAYS, rotationClock);
    const visualElapsedSeconds = (epochMs - ROTATION_REFERENCE_EPOCH_MS) / 1000;
    for (const ring of movingRingTextures) {
      ring.texture.uOffset = (((visualElapsedSeconds * ring.speed) % 1) + 1) % 1;
    }
    galaxyRoot.rotation.y =
      (((visualElapsedSeconds * 0.004) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    if (flight) {
      const progress = flight.duration <= 0 ? 1 : (nowFrame - flight.start) / flight.duration;
      if (progress >= 1) {
        applyFlight(1);
        options.onFlightSettled?.(flight.duration);
        flight = null;
      } else {
        applyFlight(progress);
      }
    }
    updateLabels();
    scene.render();
  };
  engine.runRenderLoop(render);

  // Any pointer or wheel input on the canvas takes the camera back from the
  // flight system immediately; a following pick simply starts a new flight.
  const onCanvasInterrupt = () => cancelFlight();
  options.canvas.addEventListener("pointerdown", onCanvasInterrupt);
  options.canvas.addEventListener("wheel", onCanvasInterrupt, { passive: true });

  const resize = () => engine.resize();
  const visibility = () => {
    if (document.hidden) engine.stopRenderLoop(render);
    else {
      lastFrame = performance.now();
      engine.runRenderLoop(render);
    }
  };
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", visibility);
  options.onReady();
  // The composed first paint IS the reset view; surface its framing for the
  // QA probe so a fresh load reports the same bounds a reset would.
  options.onFlightSettled?.(0);

  return {
    focusBody,
    resetCamera,
    exploreBeat,
    setSafeArea(next) {
      safeArea = { ...safeArea, ...next };
      if (selectedBodyKey) frameBody(selectedBodyKey, 180);
    },
    setHotBody(bodyKey) {
      if (hotBodyKey === bodyKey) return;
      const previous = hotBodyKey ? labelElements.get(hotBodyKey) : null;
      previous?.classList.remove("is-hot");
      hotBodyKey = bodyKey;
      const next = bodyKey ? labelElements.get(bodyKey) : null;
      next?.classList.add("is-hot");
    },
    getProjectedBodyBounds(bodyKey) {
      const mesh = meshes.get(bodyKey);
      if (!mesh) return null;
      const renderWidth = engine.getRenderWidth();
      const renderHeight = engine.getRenderHeight();
      const viewport = camera.viewport.toGlobal(renderWidth, renderHeight);
      const cssScaleX = options.canvas.clientWidth / Math.max(1, renderWidth);
      const cssScaleY = options.canvas.clientHeight / Math.max(1, renderHeight);
      const centre = Vector3.Project(
        mesh.getAbsolutePosition(),
        Matrix.Identity(),
        scene.getTransformMatrix(),
        viewport,
      );
      const boundsRadius = bodyBoundsRadius(bodyKey);
      const edge = Vector3.Project(
        mesh
          .getAbsolutePosition()
          .add(camera.getDirection(new Vector3(1, 0, 0)).scale(boundsRadius)),
        Matrix.Identity(),
        scene.getTransformMatrix(),
        viewport,
      );
      return {
        cx: centre.x * cssScaleX,
        cy: centre.y * cssScaleY,
        radiusPx: Math.hypot((edge.x - centre.x) * cssScaleX, (edge.y - centre.y) * cssScaleY),
        radiusWorld: boundsRadius,
      };
    },
    setMode,
    setOrbits(visible) {
      for (const line of orbitLines) line.setEnabled(visible);
    },
    setLabels(visible) {
      labelsVisible = visible;
    },
    setAsteroids(visible) {
      asteroidMesh?.setEnabled(visible);
    },
    setRotationMode(nextRotationMode) {
      rotationClock = setRotationClockMode(rotationClock, nextRotationMode, Date.now());
    },
    setTimelineState(next) {
      timelineState = next;
      simEpochMs = next.mode === "timeline" ? next.epochMs : Date.now();
      if (next.mode === "timeline") options.onTimelineTick?.(simEpochMs);
    },
    dispose() {
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", visibility);
      motionQuery.removeEventListener("change", onMotionPreference);
      options.canvas.removeEventListener("pointerdown", onCanvasInterrupt);
      options.canvas.removeEventListener("wheel", onCanvasInterrupt);
      engine.onContextLostObservable.remove(contextLostObserver);
      engine.onContextRestoredObservable.remove(contextRestoredObserver);
      engine.stopRenderLoop(render);
      options.labelsRoot.replaceChildren();
      scene.dispose();
      engine.dispose();
    },
  };
}

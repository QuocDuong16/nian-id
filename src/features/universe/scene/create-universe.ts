import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Engine } from "@babylonjs/core/Engines/engine";
import { PointerEventTypes } from "@babylonjs/core/Events/pointerEvents";
import { GlowLayer } from "@babylonjs/core/Layers/glowLayer";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { PointLight } from "@babylonjs/core/Lights/pointLight";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Scalar } from "@babylonjs/core/Maths/math.scalar";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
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
  presentationPosition,
  presentationRadius,
} from "./orbital";

export type UniverseMode = "solar" | "galaxy";

export type UniverseController = {
  focusBody: (bodyKey: BodyKey) => void;
  resetCamera: () => void;
  setMode: (mode: UniverseMode) => void;
  setOrbits: (visible: boolean) => void;
  setLabels: (visible: boolean) => void;
  setAsteroids: (visible: boolean) => void;
  dispose: () => void;
};

type UniverseOptions = {
  canvas: HTMLCanvasElement;
  labelsRoot: HTMLDivElement;
  locale: "vi" | "en";
  samples: PublicEphemerisSample[];
  onSelectBody: (bodyKey: BodyKey) => void;
  onReady: () => void;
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

function bodyTexture(scene: Scene, body: BodyDefinition) {
  const random = randomGenerator(hashSeed(body.key));
  return makeTexture(
    scene,
    `texture-${body.key}`,
    body.key === "sun" ? 1024 : 512,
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

function bodyMaterial(scene: Scene, body: BodyDefinition) {
  const material = new PBRMaterial(`material-${body.key}`, scene);
  material.albedoTexture = bodyTexture(scene, body);
  material.roughness = body.key === "earth" ? 0.62 : 0.9;
  material.metallic = 0;
  material.specularIntensity = body.key === "earth" ? 0.75 : 0.35;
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
  const quality = window.innerWidth < 720 || navigator.hardwareConcurrency <= 4 ? "low" : "high";
  const engine = new Engine(options.canvas, true, {
    antialias: true,
    stencil: true,
    preserveDrawingBuffer: false,
    powerPreference: "high-performance",
  });
  engine.setHardwareScalingLevel(
    Math.max(1, Math.min(quality === "low" ? 2 : 1.6, window.devicePixelRatio / 1.15)),
  );

  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.005, 0.009, 0.022, 1);
  scene.ambientColor = new Color3(0.03, 0.04, 0.08);
  scene.imageProcessingConfiguration.toneMappingEnabled = true;
  scene.imageProcessingConfiguration.exposure = 1.18;
  scene.imageProcessingConfiguration.contrast = 1.12;

  const camera = new ArcRotateCamera(
    "camera",
    -Math.PI / 2.5,
    Math.PI / 3.1,
    195,
    Vector3.Zero(),
    scene,
  );
  camera.attachControl(options.canvas, true);
  camera.lowerRadiusLimit = 3;
  camera.upperRadiusLimit = 650;
  camera.wheelDeltaPercentage = 0.02;
  camera.pinchDeltaPercentage = 0.01;
  camera.inertia = 0.82;
  camera.panningSensibility = 70;
  camera.minZ = 0.05;
  camera.maxZ = 5000;

  const sunLight = new PointLight("sun-light", Vector3.Zero(), scene);
  sunLight.intensity = 2.2;
  sunLight.diffuse = new Color3(1, 0.82, 0.55);
  sunLight.specular = new Color3(1, 0.9, 0.7);
  sunLight.range = 700;

  const fillLight = new HemisphericLight("space-fill", new Vector3(0, 1, 0), scene);
  fillLight.intensity = 0.08;
  fillLight.diffuse = new Color3(0.25, 0.35, 0.6);
  fillLight.groundColor = new Color3(0.02, 0.02, 0.04);

  const glow = new GlowLayer("glow", scene, { blurKernelSize: quality === "low" ? 32 : 48 });
  glow.intensity = 0.72;
  const solarRoot = new TransformNode("solar-root", scene);
  const galaxyRoot = new TransformNode("galaxy-root", scene);
  galaxyRoot.setEnabled(false);

  const meshes = new Map<BodyKey, Mesh>();
  const ringAnchors = new Map<BodyKey, TransformNode>();
  const movingRingTextures: Array<{ texture: DynamicTexture; speed: number }> = [];
  const labelElements = new Map<BodyKey, HTMLDivElement>();
  const orbitLines: Mesh[] = [];
  let asteroidMesh: Nullable<Mesh> = null;
  let mode: UniverseMode = "solar";
  let labelsVisible = true;
  let targetCameraRadius: number | null = null;
  let targetCameraTarget: Vector3 | null = null;
  let targetAlpha: number | null = null;
  let targetBeta: number | null = null;

  options.labelsRoot.replaceChildren();

  for (const body of bodies) {
    const mesh = CreateSphere(
      body.nameEn,
      {
        diameter: 2,
        segments: quality === "low" ? 28 : body.key === "sun" ? 64 : 48,
      },
      scene,
    );
    mesh.parent = solarRoot;
    mesh.scaling.setAll(presentationRadius(body.radiusKm, body.key));
    mesh.rotation.z = (body.tiltDegrees * Math.PI) / 180;
    mesh.material = bodyMaterial(scene, body);
    mesh.metadata = { bodyKey: body.key };
    mesh.isPickable = true;
    meshes.set(body.key, mesh);
    if (body.key === "sun") glow.addIncludedOnlyMesh(mesh);

    const label = document.createElement("div");
    label.className = "scene-label";
    label.textContent = options.locale === "vi" ? body.nameVi : body.nameEn;
    options.labelsRoot.appendChild(label);
    labelElements.set(body.key, label);

    if (body.key === "earth" || body.key === "venus" || body.key === "neptune") {
      const atmosphere = CreateSphere(
        `${body.key}-atmosphere`,
        {
          diameter: 2.08,
          segments: quality === "low" ? 20 : 32,
        },
        scene,
      );
      atmosphere.parent = mesh;
      const atmosphereMaterial = new StandardMaterial(`${body.key}-atmosphere-material`, scene);
      atmosphereMaterial.emissiveColor = Color3.FromHexString(body.color);
      atmosphereMaterial.alpha = 0.06;
      atmosphereMaterial.backFaceCulling = false;
      atmosphereMaterial.disableLighting = true;
      atmosphere.material = atmosphereMaterial;
      atmosphere.isPickable = false;
    }

    if (body.key === "saturn" || body.key === "uranus") {
      const ringAnchor = new TransformNode(`${body.key}-rings-anchor`, scene);
      ringAnchor.parent = solarRoot;
      ringAnchor.rotation.z = (body.tiltDegrees * Math.PI) / 180;
      ringAnchors.set(body.key, ringAnchor);

      const ring = CreateTorus(
        `${body.key}-rings`,
        {
          diameter: body.key === "saturn" ? 4.7 : 3.8,
          thickness: body.key === "saturn" ? 0.65 : 0.18,
          tessellation: quality === "low" ? 72 : 128,
        },
        scene,
      );
      ring.parent = ringAnchor;
      ring.scaling.setAll(presentationRadius(body.radiusKm, body.key));
      ring.rotation.x = Math.PI / 2;
      const ringMaterial = new StandardMaterial(`${body.key}-rings-material`, scene);
      ringMaterial.diffuseColor = Color3.FromHexString(body.color).scale(0.8);
      ringMaterial.emissiveColor = Color3.FromHexString(body.color).scale(0.16);
      ringMaterial.alpha = body.key === "saturn" ? 0.62 : 0.34;
      const movingTexture = ringTexture(scene, body);
      ringMaterial.diffuseTexture = movingTexture;
      movingRingTextures.push({
        texture: movingTexture,
        speed: body.key === "saturn" ? 0.0035 : 0.002,
      });
      ring.material = ringMaterial;
      ring.isPickable = false;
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

  function updatePositions(epochMs: number) {
    const live = interpolateBodies(options.samples, epochMs);
    for (const body of bodies) {
      const mesh = meshes.get(body.key);
      if (!mesh || body.key === "moon") continue;
      const raw = live.get(body.key) ?? approximatePosition(body.key, epochMs);
      if (raw) mesh.position.copyFrom(vector3(presentationPosition(raw)));
      else if (body.key === "ceres" || body.key === "pluto") {
        const radius = body.key === "ceres" ? 2.77 : 39.48;
        const speed = body.key === "ceres" ? 1682 : 90400;
        const angle = epochMs / 86_400_000 / speed;
        mesh.position.copyFrom(
          vector3(presentationPosition([Math.cos(angle) * radius, 0, Math.sin(angle) * radius])),
        );
      }
      ringAnchors.get(body.key)?.position.copyFrom(mesh.position);
    }
    const moon = meshes.get("moon");
    const earth = meshes.get("earth");
    if (moon && earth) {
      const geocentric = live.get("moon");
      const direction = geocentric
        ? vector3(geocentric).normalize()
        : new Vector3(Math.cos(epochMs / 2_360_591_510), 0.08, Math.sin(epochMs / 2_360_591_510));
      moon.position.copyFrom(earth.position.add(direction.scale(5.7)));
    }
  }

  function updateLabels() {
    const viewport = camera.viewport.toGlobal(engine.getRenderWidth(), engine.getRenderHeight());
    for (const [bodyKey, element] of labelElements) {
      const mesh = meshes.get(bodyKey);
      if (!labelsVisible || !mesh?.isEnabled()) {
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
        projected.x < engine.getRenderWidth() &&
        projected.y > 0 &&
        projected.y < engine.getRenderHeight();
      element.style.left = `${projected.x}px`;
      element.style.top = `${projected.y - (bodyKey === "sun" ? 22 : 12)}px`;
      element.style.opacity = inView ? "1" : "0";
    }
  }

  function focusBody(bodyKey: BodyKey) {
    if (mode === "galaxy" && bodyKey !== "solar-system-marker") setMode("solar");
    const mesh = meshes.get(bodyKey);
    if (!mesh) return;
    targetCameraTarget = mesh.getAbsolutePosition().clone();
    targetCameraRadius =
      bodyKey === "sun" ? 38 : bodyKey === "moon" ? 10 : Math.max(10, mesh.scaling.x * 4.5);
    targetAlpha = camera.alpha;
    targetBeta = Scalar.Clamp(camera.beta, 0.45, 1.35);
  }

  function resetCamera() {
    targetCameraTarget = Vector3.Zero();
    targetCameraRadius = mode === "solar" ? 195 : 310;
    targetAlpha = mode === "solar" ? -Math.PI / 2.5 : -Math.PI / 2.35;
    targetBeta = mode === "solar" ? Math.PI / 3.1 : 0.62;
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

  updatePositions(Date.now());
  let lastFrame = performance.now();
  const render = () => {
    const nowFrame = performance.now();
    const deltaSeconds = Math.min(0.05, (nowFrame - lastFrame) / 1000);
    lastFrame = nowFrame;
    updatePositions(Date.now());
    for (const body of bodies) {
      const mesh = meshes.get(body.key);
      if (mesh && body.rotationDays !== 0) {
        mesh.rotation.y +=
          (Math.sign(body.rotationDays) * deltaSeconds * Math.PI * 2 * 0.06) /
          Math.max(0.1, Math.abs(body.rotationDays) * 1.1);
      }
    }
    for (const ring of movingRingTextures) {
      ring.texture.uOffset = (ring.texture.uOffset + deltaSeconds * ring.speed) % 1;
    }
    galaxyRoot.rotation.y += deltaSeconds * 0.004;
    const cameraEase = 1 - Math.pow(0.001, deltaSeconds);
    if (targetCameraTarget)
      camera.target = Vector3.Lerp(camera.target, targetCameraTarget, cameraEase);
    if (targetCameraRadius !== null)
      camera.radius = Scalar.Lerp(camera.radius, targetCameraRadius, cameraEase);
    if (targetAlpha !== null)
      camera.alpha = Scalar.Lerp(camera.alpha, targetAlpha, cameraEase * 0.7);
    if (targetBeta !== null) camera.beta = Scalar.Lerp(camera.beta, targetBeta, cameraEase * 0.7);
    updateLabels();
    scene.render();
  };
  engine.runRenderLoop(render);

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

  return {
    focusBody,
    resetCamera,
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
    dispose() {
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", visibility);
      engine.stopRenderLoop(render);
      options.labelsRoot.replaceChildren();
      scene.dispose();
      engine.dispose();
    },
  };
}

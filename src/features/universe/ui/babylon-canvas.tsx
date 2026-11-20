"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { BodyKey } from "@/db/schema";
import type { PublicEphemerisSample } from "@/features/portfolio/types";
import type { UniverseController, UniverseMode } from "@/features/universe/scene/create-universe";

type BabylonCanvasProps = {
  locale: "vi" | "en";
  samples: PublicEphemerisSample[];
  priorityBodies?: BodyKey[];
  labelText?: Partial<Record<BodyKey, string>>;
  initialEpochMs?: number;
  /** Server-rendered orbital plate shown while loading and whenever WebGL cannot. */
  staticSky?: ReactNode;
  onController: (controller: UniverseController | null) => void;
  onSelectBody: (bodyKey: BodyKey) => void;
  /** Scene-initiated mode changes (focusBody leaving the galaxy). */
  onModeChange?: (mode: UniverseMode) => void;
  onReady: () => void;
  onError: () => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
  onFlightSettled?: (durationMs: number) => void;
  onTimelineTick?: (epochMs: number) => void;
};

export default function BabylonCanvas({
  locale,
  samples,
  priorityBodies,
  labelText,
  initialEpochMs,
  staticSky,
  onController,
  onSelectBody,
  onModeChange,
  onReady,
  onError,
  onContextLost,
  onContextRestored,
  onFlightSettled,
  onTimelineTick,
}: BabylonCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const timelineTickRef = useRef(onTimelineTick);
  const contextLostRef = useRef(onContextLost);
  const contextRestoredRef = useRef(onContextRestored);

  useEffect(() => {
    timelineTickRef.current = onTimelineTick;
    contextLostRef.current = onContextLost;
    contextRestoredRef.current = onContextRestored;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const labelsRoot = labelsRef.current;
    if (!canvas || !labelsRoot) return;
    let cancelled = false;
    let timedOut = false;
    let controller: UniverseController | null = null;

    let hasWebGl = false;
    try {
      const probe = document.createElement("canvas");
      hasWebGl = Boolean(probe.getContext("webgl2") || probe.getContext("webgl"));
    } catch {
      hasWebGl = false;
    }
    if (!hasWebGl) {
      onError();
      return;
    }

    const watchdog = window.setTimeout(() => {
      if (cancelled) return;
      timedOut = true;
      onError();
    }, 12_000);

    void import("@/features/universe/scene/create-universe")
      .then(async ({ createUniverse }) => {
        if (cancelled || timedOut) return;
        controller = await createUniverse({
          canvas,
          labelsRoot,
          locale,
          samples,
          ...(priorityBodies ? { priorityBodies } : {}),
          ...(labelText ? { labelText } : {}),
          ...(initialEpochMs ? { initialEpochMs } : {}),
          onSelectBody,
          ...(onModeChange ? { onModeChange } : {}),
          onReady: () => {
            if (cancelled || timedOut) return;
            window.clearTimeout(watchdog);
            onReady();
          },
          onContextLost: () => contextLostRef.current?.(),
          onContextRestored: () => contextRestoredRef.current?.(),
          onFlightSettled: (durationMs) => onFlightSettled?.(durationMs),
          onTimelineTick: (epochMs) => timelineTickRef.current?.(epochMs),
        });
        if (cancelled || timedOut) controller.dispose();
        else onController(controller);
      })
      .catch((error: unknown) => {
        // A silent catch here once hid scene crashes behind the fallback
        // notice; the console line keeps the cause diagnosable.
        console.error("universe init failed", error);
        if (!cancelled && !timedOut) onError();
      })
      .finally(() => window.clearTimeout(watchdog));

    return () => {
      cancelled = true;
      window.clearTimeout(watchdog);
      controller?.dispose();
      onController(null);
    };
    // The scene owns its own lifecycle; every input above is stable per page load.
  }, [
    locale,
    onController,
    onError,
    onReady,
    onSelectBody,
    onModeChange,
    samples,
    priorityBodies,
    labelText,
    initialEpochMs,
    onFlightSettled,
  ]);

  return (
    <div className="scene-stage">
      {staticSky}
      <canvas
        ref={canvasRef}
        className="render-canvas"
        role="img"
        aria-label={locale === "vi" ? "Mô phỏng Hệ Mặt Trời tương tác" : "Interactive Solar System"}
      />
      <div ref={labelsRef} className="scene-labels" aria-hidden="true" />
      <noscript>
        {locale === "vi"
          ? "Trải nghiệm 3D cần JavaScript; các liên kết dự án trên bản đồ tĩnh vẫn hoạt động."
          : "The 3D experience needs JavaScript; the project links on the static map still work."}
      </noscript>
    </div>
  );
}

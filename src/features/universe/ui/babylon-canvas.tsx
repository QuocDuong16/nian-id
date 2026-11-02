"use client";

import { useEffect, useRef } from "react";
import type { BodyKey } from "@/db/schema";
import type { PublicEphemerisSample } from "@/features/portfolio/types";
import type { UniverseController } from "@/features/universe/scene/create-universe";

type BabylonCanvasProps = {
  locale: "vi" | "en";
  samples: PublicEphemerisSample[];
  priorityBodies?: BodyKey[];
  onController: (controller: UniverseController | null) => void;
  onSelectBody: (bodyKey: BodyKey) => void;
  onReady: () => void;
  onError: () => void;
  onTimelineTick?: (epochMs: number) => void;
};

export default function BabylonCanvas({
  locale,
  samples,
  priorityBodies,
  onController,
  onSelectBody,
  onReady,
  onError,
  onTimelineTick,
}: BabylonCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const timelineTickRef = useRef(onTimelineTick);

  useEffect(() => {
    timelineTickRef.current = onTimelineTick;
  }, [onTimelineTick]);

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
          onSelectBody,
          onReady: () => {
            if (cancelled || timedOut) return;
            window.clearTimeout(watchdog);
            onReady();
          },
          onTimelineTick: (epochMs) => timelineTickRef.current?.(epochMs),
        });
        if (cancelled || timedOut) controller.dispose();
        else onController(controller);
      })
      .catch(() => {
        if (!cancelled && !timedOut) onError();
      })
      .finally(() => window.clearTimeout(watchdog));

    return () => {
      cancelled = true;
      window.clearTimeout(watchdog);
      controller?.dispose();
      onController(null);
    };
  }, [locale, onController, onError, onReady, onSelectBody, samples, priorityBodies]);

  return (
    <div
      className="scene-stage"
      role="img"
      aria-label={locale === "vi" ? "Mô phỏng Hệ Mặt Trời tương tác" : "Interactive Solar System"}
    >
      <canvas ref={canvasRef} className="render-canvas" />
      <div ref={labelsRef} className="scene-labels" aria-hidden="true" />
      <noscript>
        {locale === "vi"
          ? "Trải nghiệm 3D cần JavaScript; danh sách dự án vẫn có thể đọc bên ngoài canvas."
          : "The 3D experience needs JavaScript; the project list remains available outside the canvas."}
      </noscript>
    </div>
  );
}

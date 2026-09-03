"use client";

import { useEffect, useRef } from "react";
import type { BodyKey } from "@/db/schema";
import type { PublicEphemerisSample } from "@/features/portfolio/types";
import type { UniverseController } from "@/features/universe/scene/create-universe";

type BabylonCanvasProps = {
  locale: "vi" | "en";
  samples: PublicEphemerisSample[];
  onController: (controller: UniverseController | null) => void;
  onSelectBody: (bodyKey: BodyKey) => void;
  onReady: () => void;
  onError: () => void;
  onTimelineTick?: (epochMs: number) => void;
};

export default function BabylonCanvas({
  locale,
  samples,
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
    let controller: UniverseController | null = null;

    void import("@/features/universe/scene/create-universe")
      .then(async ({ createUniverse }) => {
        if (cancelled) return;
        controller = await createUniverse({
          canvas,
          labelsRoot,
          locale,
          samples,
          onSelectBody,
          onReady,
          onTimelineTick: (epochMs) => timelineTickRef.current?.(epochMs),
        });
        if (cancelled) controller.dispose();
        else onController(controller);
      })
      .catch(() => onError());

    return () => {
      cancelled = true;
      controller?.dispose();
      onController(null);
    };
  }, [locale, onController, onError, onReady, onSelectBody, samples]);

  return (
    <div
      className="scene-stage"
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

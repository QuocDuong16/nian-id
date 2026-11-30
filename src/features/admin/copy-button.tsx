"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "./action-form";

export function CopyButton({ value }: { value: string }) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  async function copy() {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
      timerRef.current = window.setTimeout(() => setState("idle"), 1800);
    } catch {
      setState("error");
      timerRef.current = window.setTimeout(() => setState("idle"), 2200);
    }
  }

  return (
    <span className="admin-copy-action">
      <Button
        type="button"
        variant="secondary"
        icon={state === "copied" ? "check" : "copy"}
        className={state === "copied" ? "is-copied" : state === "error" ? "is-error" : ""}
        onClick={copy}
      >
        {state === "copied" ? "Copied" : state === "error" ? "Copy failed" : "Copy URL"}
      </Button>
      <span className="admin-sr-only" role="status">
        {state === "copied"
          ? "URL copied to clipboard."
          : state === "error"
            ? "Could not copy URL."
            : ""}
      </span>
    </span>
  );
}

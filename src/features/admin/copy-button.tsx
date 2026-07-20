"use client";

import { useState } from "react";
import { Button } from "./action-form";

export function CopyButton({ value }: { value: string }) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
      window.setTimeout(() => setState("idle"), 1800);
    } catch {
      setState("error");
    }
  }
  return (
    <span className="admin-copy-action">
      <Button type="button" variant="ghost" icon="copy" onClick={copy}>
        {state === "copied" ? "Copied" : "Copy URL"}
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

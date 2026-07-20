"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function MediaUploader() {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "uploading" | "error">("idle");
  const [message, setMessage] = useState("");
  async function upload(formData: FormData) {
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) return;
    setState("uploading");
    setMessage("Reserving upload…");
    try {
      const reservation = await fetch("/api/admin/media/uploads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ originalName: file.name, mimeType: file.type, byteSize: file.size }),
      });
      const data = (await reservation.json()) as {
        assetId?: string;
        uploadUrl?: string;
        headers?: Record<string, string>;
        error?: string;
      };
      if (!reservation.ok || !data.assetId || !data.uploadUrl)
        throw new Error(data.error ?? "Reservation failed");
      setMessage("Uploading directly to object storage…");
      const uploaded = await fetch(data.uploadUrl, {
        method: "PUT",
        headers: data.headers ?? {},
        body: file,
      });
      if (!uploaded.ok) throw new Error("Object upload failed");
      setMessage("Verifying file signature…");
      const completed = await fetch("/api/admin/media/uploads", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ assetId: data.assetId }),
      });
      const completion = (await completed.json()) as { error?: string };
      if (!completed.ok) throw new Error(completion.error ?? "Verification failed");
      setState("idle");
      setMessage("Upload ready.");
      router.refresh();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "Upload failed");
    }
  }
  return (
    <form className="admin-upload" action={upload}>
      <input
        type="file"
        name="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif,audio/mpeg,audio/mp4,audio/ogg,audio/wav"
        required
      />
      <button className="admin-primary" disabled={state === "uploading"}>
        {state === "uploading" ? "Uploading…" : "Upload media"}
      </button>
      {message ? <span className={state === "error" ? "admin-alert" : ""}>{message}</span> : null}
    </form>
  );
}

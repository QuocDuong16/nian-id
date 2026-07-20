"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useRef, useState } from "react";
import { Button } from "./action-form";
import { AdminIcon } from "./icons";

type UploadStage = "idle" | "reserving" | "uploading" | "verifying" | "ready" | "error";

const labels: Record<UploadStage, string> = {
  idle: "Choose an image or audio file to begin.",
  reserving: "Preparing a secure upload…",
  uploading: "Uploading directly to object storage…",
  verifying: "Verifying file size and signature…",
  ready: "Upload verified and ready to use.",
  error: "Upload failed.",
};

export function MediaUploader() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const fetchAbortRef = useRef<AbortController | null>(null);
  const reservationRef = useRef<string | null>(null);
  const cancelledRef = useRef(false);
  const [file, setFile] = useState<File | null>(null);
  const [stage, setStage] = useState<UploadStage>("idle");
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState(labels.idle);
  const busy = ["reserving", "uploading", "verifying"].includes(stage);

  async function cleanupReservation(assetId: string) {
    await fetch("/api/admin/media/uploads", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ assetId }),
    }).catch(() => undefined);
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || busy) return;
    cancelledRef.current = false;
    fetchAbortRef.current = new AbortController();
    setStage("reserving");
    setMessage(labels.reserving);
    setProgress(0);
    let assetId: string | null = null;
    try {
      const reservation = await fetch("/api/admin/media/uploads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: fetchAbortRef.current.signal,
        body: JSON.stringify({ originalName: file.name, mimeType: file.type, byteSize: file.size }),
      });
      const data = (await reservation.json()) as {
        assetId?: string;
        uploadUrl?: string;
        headers?: Record<string, string>;
        error?: string;
      };
      if (!reservation.ok || !data.assetId || !data.uploadUrl) {
        throw new Error(data.error ?? "Could not prepare the upload.");
      }
      assetId = data.assetId;
      reservationRef.current = assetId;
      setStage("uploading");
      setMessage(labels.uploading);
      await uploadWithProgress(data.uploadUrl, data.headers ?? {}, file, (value) =>
        setProgress(value),
      );
      setStage("verifying");
      setMessage(labels.verifying);
      setProgress(100);
      const completed = await fetch("/api/admin/media/uploads", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ assetId }),
      });
      const completion = (await completed.json()) as { error?: string };
      if (!completed.ok)
        throw new Error(completion.error ?? "The server could not verify this file.");
      reservationRef.current = null;
      setStage("ready");
      setMessage(labels.ready);
      setFile(null);
      setProgress(100);
      formRef.current?.reset();
      router.refresh();
    } catch (error) {
      if (assetId) await cleanupReservation(assetId);
      reservationRef.current = null;
      if (cancelledRef.current) {
        setStage("idle");
        setProgress(0);
        setMessage("Upload cancelled. Choose a file when you are ready.");
      } else {
        setStage("error");
        setMessage(error instanceof Error ? error.message : labels.error);
      }
      router.refresh();
    } finally {
      xhrRef.current = null;
      fetchAbortRef.current = null;
    }
  }

  async function cancel() {
    cancelledRef.current = true;
    fetchAbortRef.current?.abort();
    xhrRef.current?.abort();
    const assetId = reservationRef.current;
    reservationRef.current = null;
    if (assetId) await cleanupReservation(assetId);
    setStage("idle");
    setProgress(0);
    setMessage("Upload cancelled. Choose a file when you are ready.");
    router.refresh();
  }

  function uploadWithProgress(
    url: string,
    headers: Record<string, string>,
    uploadFile: File,
    onProgress: (value: number) => void,
  ) {
    return new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhrRef.current = xhr;
      xhr.open("PUT", url);
      for (const [name, value] of Object.entries(headers)) xhr.setRequestHeader(name, value);
      xhr.upload.addEventListener("progress", (event) => {
        if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
      });
      xhr.addEventListener("load", () => {
        if (xhr.status >= 200 && xhr.status < 300) resolve();
        else reject(new Error("Object storage rejected the upload."));
      });
      xhr.addEventListener("error", () => reject(new Error("The upload connection failed.")));
      xhr.addEventListener("abort", () => reject(new Error("Upload cancelled.")));
      xhr.send(uploadFile);
    });
  }

  return (
    <form ref={formRef} className="admin-upload" onSubmit={upload} aria-busy={busy}>
      <label className={`admin-file-picker${file ? " has-file" : ""}`}>
        <input
          type="file"
          name="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif,audio/mpeg,audio/mp4,audio/ogg,audio/wav"
          required
          disabled={busy}
          onChange={(event) => {
            const selected = event.target.files?.[0] ?? null;
            setFile(selected);
            setStage("idle");
            setProgress(0);
            setMessage(selected ? `${selected.name} · ${formatBytes(selected.size)}` : labels.idle);
          }}
        />
        <span className="admin-file-icon">
          <AdminIcon name={file?.type.startsWith("audio/") ? "audio" : "image"} />
        </span>
        <span>
          <strong>{file ? file.name : "Choose image or audio"}</strong>
          <small>{file ? formatBytes(file.size) : "Images up to 12 MB · audio up to 35 MB"}</small>
        </span>
      </label>
      {busy || stage === "ready" ? (
        <div className="admin-upload-progress">
          <progress
            max={100}
            value={stage === "reserving" || stage === "verifying" ? undefined : progress}
          />
          <span>
            {stage === "uploading" ? `${progress}%` : stage === "ready" ? "100%" : "Working…"}
          </span>
        </div>
      ) : null}
      <div className="admin-upload-status">
        <p
          className={stage === "error" ? "is-error" : stage === "ready" ? "is-success" : ""}
          role={stage === "error" ? "alert" : "status"}
        >
          {message}
        </p>
        <div>
          {busy && stage !== "verifying" ? (
            <Button type="button" variant="ghost" onClick={cancel}>
              Cancel
            </Button>
          ) : null}
          <Button type="submit" variant="primary" icon="plus" disabled={!file || busy}>
            {busy ? "Uploading…" : "Upload media"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1_000_000) return `${(bytes / 1_000).toFixed(0)} KB`;
  return `${(bytes / 1_000_000).toFixed(2)} MB`;
}

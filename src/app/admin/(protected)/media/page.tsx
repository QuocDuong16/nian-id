/* eslint-disable @next/next/no-img-element -- S3 endpoint and host are runtime-administered. */
import { desc } from "drizzle-orm";
import { mediaAssets } from "@/db/schema";
import { MediaUploader } from "@/features/admin/media-uploader";
import { db } from "@/server/db/client";
import { deleteMedia } from "../actions";

export default async function MediaPage() {
  const assets = await db
    .select()
    .from(mediaAssets)
    .orderBy(desc(mediaAssets.createdAt))
    .limit(250);
  return (
    <>
      <header className="admin-heading">
        <div>
          <p>OBJECT STORAGE</p>
          <h1>Media library</h1>
        </div>
      </header>
      <section className="admin-card">
        <h2>Upload</h2>
        <p>
          Images up to 12 MB and audio up to 35 MB. The browser uploads through a short-lived
          presigned URL; the server verifies size and file signature before publishing.
        </p>
        <MediaUploader />
      </section>
      <section className="media-grid">
        {assets.map((asset) => (
          <article className="media-card" key={asset.id}>
            {asset.mimeType.startsWith("image/") && asset.publicUrl ? (
              <img src={asset.publicUrl} alt="" loading="lazy" />
            ) : (
              <div className="media-placeholder">
                {asset.mimeType.startsWith("audio/") ? "AUDIO" : "PENDING"}
              </div>
            )}
            <div>
              <strong>{asset.originalName}</strong>
              <span>
                {(asset.byteSize / 1_000_000).toFixed(2)} MB · {asset.status}
              </span>
            </div>
            {asset.status !== "deleted" ? (
              <form action={deleteMedia}>
                <input type="hidden" name="id" value={asset.id} />
                <button className="admin-danger">Delete</button>
              </form>
            ) : null}
          </article>
        ))}
      </section>
    </>
  );
}

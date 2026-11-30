import { and, count, desc, eq, ilike, or } from "drizzle-orm";
import Image from "next/image";
import { mediaAssets } from "@/db/schema";
import { ConfirmDialog } from "@/features/admin/confirm-dialog";
import { CopyButton } from "@/features/admin/copy-button";
import { queryChoice, queryPage, queryValue, type SearchParams } from "@/features/admin/filters";
import { ListFilters, Pagination } from "@/features/admin/list-filters";
import { MediaUploader } from "@/features/admin/media-uploader";
import { CountLabel, EmptyState, FormSection, PageHeader, StatusBadge } from "@/features/admin/ui";
import { db } from "@/server/db/client";
import { deleteMedia } from "../actions";

const mediaTypes = ["all", "image", "audio"] as const;
const mediaStatuses = ["all", "pending", "ready", "deleted"] as const;
const PAGE_SIZE = 48;

export default async function MediaPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const query = queryValue(params, "q");
  const type = queryChoice(params, "type", mediaTypes, "all");
  const status = queryChoice(params, "status", mediaStatuses, "all");
  const page = queryPage(params);
  const condition = and(
    status === "all" ? undefined : eq(mediaAssets.status, status),
    type === "all" ? undefined : ilike(mediaAssets.mimeType, `${type}/%`),
    query
      ? or(ilike(mediaAssets.originalName, `%${query}%`), ilike(mediaAssets.mimeType, `%${query}%`))
      : undefined,
  );
  const [assets, [filteredRow], [totalRow]] = await Promise.all([
    db
      .select()
      .from(mediaAssets)
      .where(condition)
      .orderBy(desc(mediaAssets.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ value: count() }).from(mediaAssets).where(condition),
    db.select({ value: count() }).from(mediaAssets),
  ]);
  const filtered = filteredRow?.value ?? 0;
  const total = totalRow?.value ?? 0;
  const pages = Math.max(1, Math.ceil(filtered / PAGE_SIZE));
  const hasFilters = Boolean(query || type !== "all" || status !== "all");

  return (
    <>
      <PageHeader title="Media library" />
      <FormSection
        title="Upload"
        description="Upload images (JPEG, PNG, WebP, AVIF, GIF up to 12 MB) or audio (MP3, M4A, OGG, WAV up to 35 MB). Files are verified before they can be used."
      >
        <MediaUploader />
      </FormSection>
      <ListFilters
        searchPlaceholder="Search filename or file type…"
        filters={[
          {
            name: "type",
            label: "File type",
            options: [
              { label: "All files", value: "all" },
              { label: "Images", value: "image" },
              { label: "Audio", value: "audio" },
            ],
          },
          {
            name: "status",
            label: "Status",
            options: [
              { label: "All statuses", value: "all" },
              { label: "Pending", value: "pending" },
              { label: "Ready", value: "ready" },
              { label: "Deleted", value: "deleted" },
            ],
          },
        ]}
      />
      <CountLabel filtered={filtered} total={total} noun={filtered === 1 ? "asset" : "assets"} />
      {assets.length ? (
        <section className="admin-media-grid" aria-label="Media assets">
          {assets.map((asset) => (
            <article className="admin-media-card" key={asset.id}>
              <div className="admin-media-preview">
                {asset.mimeType.startsWith("image/") && asset.publicUrl ? (
                  <Image
                    src={asset.publicUrl}
                    alt={asset.originalName}
                    width={asset.width ?? 640}
                    height={asset.height ?? 400}
                    sizes="(max-width: 720px) 100vw, 320px"
                    unoptimized
                  />
                ) : asset.mimeType.startsWith("audio/") && asset.publicUrl ? (
                  <div className="admin-audio-card">
                    <span aria-hidden="true">AUDIO</span>
                    <audio controls preload="metadata" src={asset.publicUrl}>
                      <track kind="captions" />
                    </audio>
                  </div>
                ) : (
                  <div className="admin-media-placeholder">
                    {asset.status === "pending" ? "VERIFYING" : "NO PREVIEW"}
                  </div>
                )}
              </div>
              <div className="admin-media-copy">
                <strong title={asset.originalName}>{asset.originalName}</strong>
                <span>
                  {(asset.byteSize / 1_000_000).toFixed(2)} MB · {asset.mimeType}
                </span>
                <div>
                  <StatusBadge status={asset.status} />
                </div>
              </div>
              <footer>
                {asset.publicUrl ? <CopyButton value={asset.publicUrl} /> : <span />}
                {asset.status !== "deleted" ? (
                  <ConfirmDialog
                    action={deleteMedia}
                    hiddenFields={{ id: asset.id }}
                    title="Delete this media asset?"
                    description={`“${asset.originalName}” will be removed from storage and stop appearing anywhere it is used.`}
                    triggerLabel="Delete"
                    confirmLabel="Delete asset"
                    triggerVariant="ghost"
                  />
                ) : null}
              </footer>
            </article>
          ))}
        </section>
      ) : (
        <section className="admin-card">
          <EmptyState
            icon="media"
            title={hasFilters ? "No media matches" : "No media uploaded"}
            description={
              hasFilters
                ? "Clear or adjust the file type and status filters."
                : "Upload an image or audio file above."
            }
          />
        </section>
      )}
      <Pagination page={page} pages={pages} />
    </>
  );
}

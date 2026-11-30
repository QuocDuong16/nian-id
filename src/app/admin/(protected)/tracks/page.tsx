import { and, asc, count, eq, ilike, or } from "drizzle-orm";
import { mediaAssets, tracks } from "@/db/schema";
import { ActionForm, SubmitButton } from "@/features/admin/action-form";
import { ConfirmDialog } from "@/features/admin/confirm-dialog";
import { queryChoice, queryValue, type SearchParams } from "@/features/admin/filters";
import { CheckboxField, NumberField, SelectField, TextField } from "@/features/admin/form-fields";
import { AdminIcon } from "@/features/admin/icons";
import { ListFilters } from "@/features/admin/list-filters";
import { CountLabel, EmptyState, PageHeader, StatusBadge } from "@/features/admin/ui";
import { db } from "@/server/db/client";
import { createTrack, deleteTrack, updateTrack } from "../actions";

const sources = ["all", "procedural", "media"] as const;
const visibility = ["all", "published", "hidden"] as const;

function frequencies(recipe: { frequencies: number[] } | null) {
  return recipe?.frequencies.join(", ") ?? "110, 164.81, 220";
}

export default async function TracksPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const query = queryValue(params, "q");
  const source = queryChoice(params, "source", sources, "all");
  const visible = queryChoice(params, "visibility", visibility, "all");
  const condition = and(
    source === "all" ? undefined : eq(tracks.sourceType, source),
    visible === "all" ? undefined : eq(tracks.published, visible === "published"),
    query
      ? or(
          ilike(tracks.slug, `%${query}%`),
          ilike(tracks.title, `%${query}%`),
          ilike(tracks.artist, `%${query}%`),
        )
      : undefined,
  );
  const [items, assets, [totalRow]] = await Promise.all([
    db.select().from(tracks).where(condition).orderBy(asc(tracks.sortOrder)),
    db
      .select()
      .from(mediaAssets)
      .where(and(eq(mediaAssets.status, "ready"), ilike(mediaAssets.mimeType, "audio/%")))
      .orderBy(asc(mediaAssets.originalName)),
    db.select({ value: count() }).from(tracks),
  ]);
  const assetMap = new Map(assets.map((asset) => [asset.id, asset]));
  const total = totalRow?.value ?? 0;
  const hasFilters = Boolean(query || source !== "all" || visible !== "all");

  return (
    <>
      <PageHeader title="Music" />
      <p className="admin-page-lead">
        Synthesized tracks are generated in the browser from frequencies below; media tracks play a
        verified audio file.
      </p>
      <ListFilters
        searchPlaceholder="Search title, artist or slug…"
        filters={[
          {
            name: "source",
            label: "Source",
            options: [
              { label: "All sources", value: "all" },
              { label: "Procedural", value: "procedural" },
              { label: "Media", value: "media" },
            ],
          },
          {
            name: "visibility",
            label: "Visibility",
            options: [
              { label: "All", value: "all" },
              { label: "Published", value: "published" },
              { label: "Hidden", value: "hidden" },
            ],
          },
        ]}
      />
      <CountLabel
        filtered={items.length}
        total={total}
        noun={items.length === 1 ? "track" : "tracks"}
      />
      <div className="admin-editor-list">
        {items.length ? (
          items.map((item) => {
            const asset = item.mediaAssetId ? assetMap.get(item.mediaAssetId) : undefined;
            return (
              <details className="admin-editor-card" key={item.id}>
                <summary>
                  <span className="admin-editor-summary">
                    <strong>{item.title}</strong>
                    <span>
                      {item.sourceType === "procedural" ? "Procedural" : "Media"} · {item.artist} ·{" "}
                      {item.slug} · {item.durationSeconds}s
                    </span>
                  </span>
                  <span className="admin-editor-summary-badges">
                    <StatusBadge status={item.published ? "visible" : "hidden"} />
                  </span>
                </summary>
                <div className="admin-editor-body">
                  {asset?.publicUrl ? (
                    <audio
                      className="admin-audio-preview"
                      controls
                      preload="metadata"
                      src={asset.publicUrl}
                    >
                      <track kind="captions" />
                    </audio>
                  ) : null}
                  <ActionForm action={updateTrack} trackDirty>
                    <input type="hidden" name="id" value={item.id} />
                    <TrackFields
                      slug={item.slug}
                      title={item.title}
                      artist={item.artist}
                      sourceType={item.sourceType}
                      mediaAssetId={item.mediaAssetId ?? ""}
                      frequencies={frequencies(item.recipe)}
                      durationSeconds={item.durationSeconds}
                      hue={item.hue}
                      sortOrder={item.sortOrder}
                      published={item.published}
                      assets={assets}
                    />
                    <div className="admin-editor-actions">
                      <ConfirmDialog
                        action={deleteTrack}
                        hiddenFields={{ id: item.id }}
                        title="Delete this track?"
                        description={`“${item.title}” will be removed from the public playlist.`}
                        confirmLabel="Delete track"
                      />
                      <SubmitButton variant="primary" icon="check" pendingLabel="Saving…">
                        Save track
                      </SubmitButton>
                    </div>
                  </ActionForm>
                </div>
              </details>
            );
          })
        ) : (
          <EmptyState
            icon="music"
            title={hasFilters ? "No tracks match" : "No tracks yet"}
            description={
              hasFilters ? "Clear or adjust the filters." : "Add the first playlist track below."
            }
          />
        )}
      </div>
      <details className="admin-create-panel">
        <summary>
          <span className="admin-editor-summary">
            <strong>Add track</strong>
            <span>Create a procedural or media-backed track.</span>
          </span>
          <span className="admin-disclosure-icon" aria-hidden="true">
            <AdminIcon name="chevron" />
          </span>
        </summary>
        <div className="admin-create-panel-body">
          <ActionForm action={createTrack}>
            <TrackFields sortOrder={total + 1} published assets={assets} />
            <div className="admin-editor-actions">
              <span />
              <SubmitButton variant="primary" icon="plus" pendingLabel="Creating…">
                Create track
              </SubmitButton>
            </div>
          </ActionForm>
        </div>
      </details>
    </>
  );
}

type AudioAsset = { id: string; originalName: string };

function TrackFields({
  slug = "",
  title = "",
  artist = "",
  sourceType = "procedural",
  mediaAssetId = "",
  frequencies = "110, 164.81, 220",
  durationSeconds = 180,
  hue = 0,
  sortOrder,
  published = false,
  assets,
}: {
  slug?: string;
  title?: string;
  artist?: string;
  sourceType?: "procedural" | "media";
  mediaAssetId?: string;
  frequencies?: string;
  durationSeconds?: number;
  hue?: number;
  sortOrder: number;
  published?: boolean;
  assets: AudioAsset[];
}) {
  return (
    <div className="admin-form-grid admin-form-grid--three">
      <TextField label="Slug" name="slug" defaultValue={slug} autoComplete="off" />
      <TextField label="Title" name="title" defaultValue={title} />
      <TextField label="Artist" name="artist" defaultValue={artist} />
      <SelectField label="Source" name="sourceType" defaultValue={sourceType}>
        <option value="procedural">Procedural</option>
        <option value="media">Media asset</option>
      </SelectField>
      <SelectField
        label="Audio asset"
        name="mediaAssetId"
        description="Required when source is Media asset."
        required={false}
        defaultValue={mediaAssetId}
      >
        <option value="">None / procedural</option>
        {assets.map((asset) => (
          <option value={asset.id} key={asset.id}>
            {asset.originalName}
          </option>
        ))}
      </SelectField>
      <TextField
        label="Frequencies (Hz)"
        name="frequencies"
        description="One to six positive numbers separated by commas."
        defaultValue={frequencies}
      />
      <NumberField
        label="Duration (seconds)"
        name="durationSeconds"
        min={1}
        defaultValue={durationSeconds}
      />
      <NumberField
        label="Hue (0–360)"
        description="Stored track metadata (not rendered in the current audio bar)."
        name="hue"
        min={0}
        max={360}
        defaultValue={hue}
      />
      <NumberField label="Order" name="sortOrder" defaultValue={sortOrder} />
      <CheckboxField
        label="Published"
        description="Visible in the public music player."
        name="published"
        defaultChecked={published}
        required={false}
      />
    </div>
  );
}

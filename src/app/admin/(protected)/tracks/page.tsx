import { asc, eq } from "drizzle-orm";
import { mediaAssets, tracks } from "@/db/schema";
import { Check, Field } from "@/features/admin/form-fields";
import { db } from "@/server/db/client";
import { createTrack, deleteTrack, updateTrack } from "../actions";

function frequencies(recipe: { frequencies: number[] } | null) {
  return recipe?.frequencies.join(", ") ?? "110, 164.81, 220";
}

export default async function TracksPage() {
  const [items, assets] = await Promise.all([
    db.select().from(tracks).orderBy(asc(tracks.sortOrder)),
    db.select().from(mediaAssets).where(eq(mediaAssets.status, "ready")),
  ]);
  return (
    <>
      <header className="admin-heading">
        <div>
          <p>CONTENT</p>
          <h1>Music</h1>
        </div>
      </header>
      <p className="admin-lead">
        Procedural tracks keep the original demo’s Web Audio experience. Media tracks use an
        uploaded audio asset.
      </p>
      <div className="admin-stack">
        {items.map((item) => (
          <form className="admin-card admin-form" action={updateTrack} key={item.id}>
            <input type="hidden" name="id" value={item.id} />
            <div className="admin-card-head">
              <h2>{item.title}</h2>
              <button className="admin-primary">Save</button>
            </div>
            <div className="admin-form-grid">
              <Field label="Slug" name="slug" defaultValue={item.slug} />
              <Field label="Title" name="title" defaultValue={item.title} />
              <Field label="Artist" name="artist" defaultValue={item.artist} />
              <Field label="Source" name="sourceType">
                <select name="sourceType" defaultValue={item.sourceType}>
                  <option>procedural</option>
                  <option>media</option>
                </select>
              </Field>
              <Field label="Audio asset" name="mediaAssetId" required={false}>
                <select name="mediaAssetId" defaultValue={item.mediaAssetId ?? ""}>
                  <option value="">None / procedural</option>
                  {assets.map((asset) => (
                    <option value={asset.id} key={asset.id}>
                      {asset.originalName}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label="Frequencies (Hz)"
                name="frequencies"
                defaultValue={frequencies(item.recipe)}
              />
              <Field
                label="Duration seconds"
                name="durationSeconds"
                type="number"
                defaultValue={item.durationSeconds}
              />
              <Field label="Artwork hue" name="hue" type="number" defaultValue={item.hue} />
              <Field label="Order" name="sortOrder" type="number" defaultValue={item.sortOrder} />
              <Check label="Published" name="published" defaultChecked={item.published} />
            </div>
            <button className="admin-danger" formAction={deleteTrack}>
              Delete
            </button>
          </form>
        ))}
      </div>
      <form className="admin-card admin-form" action={createTrack}>
        <div className="admin-card-head">
          <h2>Add track</h2>
          <button className="admin-primary">Create</button>
        </div>
        <div className="admin-form-grid">
          <Field label="Slug" name="slug" />
          <Field label="Title" name="title" />
          <Field label="Artist" name="artist" />
          <Field label="Source" name="sourceType">
            <select name="sourceType">
              <option>procedural</option>
              <option>media</option>
            </select>
          </Field>
          <Field label="Frequencies (Hz)" name="frequencies" defaultValue="110, 164.81, 220" />
          <Field label="Duration seconds" name="durationSeconds" type="number" defaultValue={180} />
          <Field label="Artwork hue" name="hue" type="number" defaultValue={0} />
          <Field label="Order" name="sortOrder" type="number" defaultValue={items.length + 1} />
          <Check label="Published" name="published" defaultChecked />
        </div>
      </form>
    </>
  );
}

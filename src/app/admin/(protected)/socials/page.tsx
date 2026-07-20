import { asc } from "drizzle-orm";
import { socialLinks } from "@/db/schema";
import { Check, Field } from "@/features/admin/form-fields";
import { db } from "@/server/db/client";
import { createSocial, deleteSocial, updateSocial } from "../actions";

export default async function SocialsPage() {
  const items = await db.select().from(socialLinks).orderBy(asc(socialLinks.sortOrder));
  return (
    <>
      <header className="admin-heading">
        <div>
          <p>CONTENT</p>
          <h1>Social links</h1>
        </div>
      </header>
      <div className="admin-stack">
        {items.map((item) => (
          <form
            className="admin-card admin-form admin-row-form"
            action={updateSocial}
            key={item.id}
          >
            <input type="hidden" name="id" value={item.id} />
            <Field label="Platform" name="platform" defaultValue={item.platform} />
            <Field label="Label" name="label" defaultValue={item.label} />
            <Field label="URL / mailto" name="url" defaultValue={item.url} />
            <Field label="Order" name="sortOrder" type="number" defaultValue={item.sortOrder} />
            <Check label="Published" name="published" defaultChecked={item.published} />
            <button className="admin-primary">Save</button>
            <button className="admin-danger" formAction={deleteSocial}>
              Delete
            </button>
          </form>
        ))}
      </div>
      <form className="admin-card admin-form admin-row-form" action={createSocial}>
        <Field label="Platform" name="platform" />
        <Field label="Label" name="label" />
        <Field label="URL / mailto" name="url" />
        <Field label="Order" name="sortOrder" type="number" defaultValue={items.length + 1} />
        <Check label="Published" name="published" defaultChecked />
        <button className="admin-primary">Add link</button>
      </form>
    </>
  );
}

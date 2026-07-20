import { asc } from "drizzle-orm";
import { capabilities, capabilityTranslations } from "@/db/schema";
import { Check, Field, TextArea } from "@/features/admin/form-fields";
import { db } from "@/server/db/client";
import { createCapability, deleteCapability, updateCapability } from "../actions";

export default async function CapabilitiesPage() {
  const [items, translations] = await Promise.all([
    db.select().from(capabilities).orderBy(asc(capabilities.sortOrder)),
    db.select().from(capabilityTranslations),
  ]);
  const localized = new Map(translations.map((row) => [`${row.capabilityId}:${row.locale}`, row]));
  return (
    <>
      <header className="admin-heading">
        <div>
          <p>CONTENT</p>
          <h1>Skills & technologies</h1>
        </div>
      </header>
      <div className="admin-stack">
        {items.map((item) => (
          <form className="admin-card admin-form" action={updateCapability} key={item.id}>
            <input type="hidden" name="id" value={item.id} />
            <div className="admin-card-head">
              <h2>{item.slug}</h2>
              <button className="admin-primary">Save</button>
            </div>
            <div className="admin-form-grid">
              <Field label="Slug" name="slug" defaultValue={item.slug} />
              <Field label="Kind" name="kind">
                <select name="kind" defaultValue={item.kind}>
                  <option>skill</option>
                  <option>technology</option>
                </select>
              </Field>
              <Field label="Order" name="sortOrder" type="number" defaultValue={item.sortOrder} />
              <Check label="Published" name="published" defaultChecked={item.published} />
            </div>
            {(["vi", "en"] as const).map((locale) => {
              const row = localized.get(`${item.id}:${locale}`);
              return (
                <fieldset className="locale-fields" key={locale}>
                  <legend>{locale.toUpperCase()}</legend>
                  <div className="admin-form-grid">
                    <Field label="Name" name={`${locale}.name`} defaultValue={row?.name} />
                    <TextArea
                      label="Description"
                      name={`${locale}.description`}
                      defaultValue={row?.description}
                      rows={2}
                    />
                  </div>
                </fieldset>
              );
            })}
            <button className="admin-danger" formAction={deleteCapability}>
              Delete
            </button>
          </form>
        ))}
      </div>
      <form className="admin-card admin-form" action={createCapability}>
        <div className="admin-card-head">
          <h2>Add capability</h2>
          <button className="admin-primary">Create</button>
        </div>
        <div className="admin-form-grid">
          <Field label="Slug" name="slug" />
          <Field label="Kind" name="kind">
            <select name="kind">
              <option>skill</option>
              <option>technology</option>
            </select>
          </Field>
          <Field label="Order" name="sortOrder" type="number" defaultValue={items.length + 1} />
          <Check label="Published" name="published" defaultChecked />
        </div>
        {(["vi", "en"] as const).map((locale) => (
          <fieldset className="locale-fields" key={locale}>
            <legend>{locale.toUpperCase()}</legend>
            <div className="admin-form-grid">
              <Field label="Name" name={`${locale}.name`} />
              <TextArea label="Description" name={`${locale}.description`} rows={2} />
            </div>
          </fieldset>
        ))}
      </form>
    </>
  );
}

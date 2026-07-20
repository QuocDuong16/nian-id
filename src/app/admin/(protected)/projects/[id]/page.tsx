import { and, asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  capabilities,
  capabilityTranslations,
  mediaAssets,
  projectCapabilities,
  projectPlanetMappings,
  projectSections,
  projectSectionTranslations,
  projectTranslations,
  projects,
} from "@/db/schema";
import { Check, Field, LocaleFields, TextArea } from "@/features/admin/form-fields";
import { db } from "@/server/db/client";
import {
  createProjectSection,
  deleteProject,
  deleteProjectSection,
  setProjectCapabilities,
  updateProject,
  updateProjectSection,
} from "../../actions";

const bodies = [
  "none",
  "sun",
  "mercury",
  "venus",
  "earth",
  "moon",
  "mars",
  "jupiter",
  "saturn",
  "uranus",
  "neptune",
  "ceres",
  "pluto",
  "solar-system-marker",
];
const kinds = ["text", "media", "gallery", "quote", "metrics", "link"];

export default async function ProjectEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [
    projectRows,
    translations,
    mappingRows,
    sections,
    sectionTranslations,
    assets,
    capabilityRows,
    assignedRows,
  ] = await Promise.all([
    db.select().from(projects).where(eq(projects.id, id)).limit(1),
    db.select().from(projectTranslations).where(eq(projectTranslations.projectId, id)),
    db.select().from(projectPlanetMappings).where(eq(projectPlanetMappings.projectId, id)).limit(1),
    db
      .select()
      .from(projectSections)
      .where(eq(projectSections.projectId, id))
      .orderBy(asc(projectSections.sortOrder)),
    db.select().from(projectSectionTranslations),
    db
      .select()
      .from(mediaAssets)
      .where(eq(mediaAssets.status, "ready"))
      .orderBy(asc(mediaAssets.originalName)),
    db
      .select({ id: capabilities.id, slug: capabilities.slug, name: capabilityTranslations.name })
      .from(capabilities)
      .innerJoin(
        capabilityTranslations,
        and(
          eq(capabilityTranslations.capabilityId, capabilities.id),
          eq(capabilityTranslations.locale, "vi"),
        ),
      )
      .orderBy(asc(capabilities.sortOrder)),
    db.select().from(projectCapabilities).where(eq(projectCapabilities.projectId, id)),
  ]);
  const project = projectRows[0];
  if (!project) notFound();
  const localized = Object.fromEntries(translations.map((row) => [row.locale, row]));
  const sectionLocale = new Map(
    sectionTranslations.map((row) => [`${row.sectionId}:${row.locale}`, row]),
  );
  const assigned = new Set(assignedRows.map((row) => row.capabilityId));
  return (
    <>
      <header className="admin-heading">
        <div>
          <p>PROJECT</p>
          <h1>{localized.vi?.title ?? project.slug}</h1>
        </div>
        <Link href="/admin/projects">← All projects</Link>
      </header>
      <form className="admin-card admin-form" action={updateProject}>
        <input type="hidden" name="id" value={project.id} />
        <div className="admin-card-head">
          <h2>Core content</h2>
          <button className="admin-primary">Save project</button>
        </div>
        <div className="admin-form-grid">
          <Field label="Slug" name="slug" defaultValue={project.slug} />
          <Field label="Year" name="year" defaultValue={project.year} />
          <Field label="Status" name="status">
            <select name="status" defaultValue={project.status}>
              <option>draft</option>
              <option>published</option>
              <option>archived</option>
            </select>
          </Field>
          <Field label="Planet mapping" name="bodyKey">
            <select name="bodyKey" defaultValue={mappingRows[0]?.bodyKey ?? "none"}>
              {bodies.map((body) => (
                <option key={body}>{body}</option>
              ))}
            </select>
          </Field>
          <Field label="Order" name="sortOrder" type="number" defaultValue={project.sortOrder} />
          <Check label="Featured" name="featured" defaultChecked={project.featured} />
        </div>
        <LocaleFields locale="vi" values={{ ...localized.vi }} project />
        <LocaleFields locale="en" values={{ ...localized.en }} project />
      </form>
      <section className="admin-card">
        <h2>Skills & technologies</h2>
        <form action={setProjectCapabilities} className="admin-form">
          <input type="hidden" name="projectId" value={project.id} />
          <div className="admin-check-grid">
            {capabilityRows.map((item) => (
              <Check
                key={item.id}
                name="capabilityId"
                label={`${item.name} (${item.slug})`}
                defaultChecked={assigned.has(item.id)}
              />
            ))}
          </div>
          <button className="admin-primary">Save capabilities</button>
        </form>
      </section>
      <section className="admin-card">
        <h2>Case study sections</h2>
        <div className="admin-stack">
          {sections.map((section) => {
            const vi = sectionLocale.get(`${section.id}:vi`);
            const en = sectionLocale.get(`${section.id}:en`);
            return (
              <form
                className="admin-form admin-subcard"
                action={updateProjectSection}
                key={section.id}
              >
                <input type="hidden" name="id" value={section.id} />
                <input type="hidden" name="projectId" value={project.id} />
                <div className="admin-card-head">
                  <strong>Section #{section.sortOrder}</strong>
                  <button className="admin-primary">Save</button>
                </div>
                <div className="admin-form-grid">
                  <Field label="Kind" name="kind">
                    <select name="kind" defaultValue={section.kind}>
                      {kinds.map((kind) => (
                        <option key={kind}>{kind}</option>
                      ))}
                    </select>
                  </Field>
                  <Field
                    label="Order"
                    name="sortOrder"
                    type="number"
                    defaultValue={section.sortOrder}
                  />
                  <Field label="Media" name="mediaAssetId" required={false}>
                    <select name="mediaAssetId" defaultValue={section.mediaAssetId ?? ""}>
                      <option value="">No media</option>
                      {assets.map((asset) => (
                        <option value={asset.id} key={asset.id}>
                          {asset.originalName}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                {(["vi", "en"] as const).map((locale) => {
                  const row = locale === "vi" ? vi : en;
                  return (
                    <fieldset className="locale-fields" key={locale}>
                      <legend>{locale.toUpperCase()}</legend>
                      <div className="admin-form-grid">
                        <Field
                          label="Heading"
                          name={`${locale}.heading`}
                          defaultValue={row?.heading}
                          required={false}
                        />
                        <TextArea
                          label="Body (Markdown)"
                          name={`${locale}.bodyMarkdown`}
                          defaultValue={row?.bodyMarkdown}
                          rows={6}
                        />
                        <Field
                          label="Caption"
                          name={`${locale}.caption`}
                          defaultValue={row?.caption}
                          required={false}
                        />
                      </div>
                    </fieldset>
                  );
                })}
                <button formAction={deleteProjectSection} className="admin-danger">
                  Delete section
                </button>
              </form>
            );
          })}
        </div>
        <form className="admin-form admin-subcard" action={createProjectSection}>
          <input type="hidden" name="projectId" value={project.id} />
          <h3>Add section</h3>
          <div className="admin-form-grid">
            <Field label="Kind" name="kind">
              <select name="kind">
                {kinds.map((kind) => (
                  <option key={kind}>{kind}</option>
                ))}
              </select>
            </Field>
            <Field
              label="Order"
              name="sortOrder"
              type="number"
              defaultValue={sections.length + 1}
            />
            <Field label="Media" name="mediaAssetId" required={false}>
              <select name="mediaAssetId">
                <option value="">No media</option>
                {assets.map((asset) => (
                  <option value={asset.id} key={asset.id}>
                    {asset.originalName}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          {(["vi", "en"] as const).map((locale) => (
            <fieldset className="locale-fields" key={locale}>
              <legend>{locale.toUpperCase()}</legend>
              <div className="admin-form-grid">
                <Field label="Heading" name={`${locale}.heading`} required={false} />
                <TextArea label="Body (Markdown)" name={`${locale}.bodyMarkdown`} />
                <Field label="Caption" name={`${locale}.caption`} required={false} />
              </div>
            </fieldset>
          ))}
          <button className="admin-primary">Add section</button>
        </form>
      </section>
      <form className="admin-card admin-danger-zone" action={deleteProject}>
        <input type="hidden" name="id" value={project.id} />
        <div>
          <h2>Danger zone</h2>
          <p>Deletes this project, translations, mappings and case-study sections.</p>
        </div>
        <button className="admin-danger">Delete project</button>
      </form>
    </>
  );
}

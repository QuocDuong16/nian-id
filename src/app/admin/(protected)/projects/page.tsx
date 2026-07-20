import { and, asc, eq } from "drizzle-orm";
import Link from "next/link";
import { projectPlanetMappings, projects, projectTranslations } from "@/db/schema";
import { Check, Field, LocaleFields } from "@/features/admin/form-fields";
import { db } from "@/server/db/client";
import { createProject } from "../actions";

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
const empty = {
  title: "",
  category: "",
  shortSummary: "",
  role: "",
  focus: "",
  statusLabel: "",
  orbitLabel: "",
  description: "",
  highlight: "",
  seoTitle: "",
  seoDescription: "",
};

export default async function ProjectsAdminPage() {
  const rows = await db
    .select({
      id: projects.id,
      slug: projects.slug,
      status: projects.status,
      year: projects.year,
      title: projectTranslations.title,
      bodyKey: projectPlanetMappings.bodyKey,
    })
    .from(projects)
    .innerJoin(
      projectTranslations,
      and(eq(projectTranslations.projectId, projects.id), eq(projectTranslations.locale, "vi")),
    )
    .leftJoin(projectPlanetMappings, eq(projectPlanetMappings.projectId, projects.id))
    .orderBy(asc(projects.sortOrder));
  return (
    <>
      <header className="admin-heading">
        <div>
          <p>CONTENT</p>
          <h1>Projects</h1>
        </div>
      </header>
      <section className="admin-card">
        <h2>Existing projects</h2>
        <div className="admin-list">
          {rows.map((row) => (
            <Link className="admin-list-row" href={`/admin/projects/${row.id}`} key={row.id}>
              <strong>{row.title}</strong>
              <span>
                {row.slug} · {row.year} · {row.bodyKey ?? "unmapped"}
              </span>
              <i className={`status-pill status-${row.status}`}>{row.status}</i>
            </Link>
          ))}
        </div>
      </section>
      <form className="admin-card admin-form" action={createProject}>
        <div className="admin-card-head">
          <h2>Create project</h2>
          <button className="admin-primary">Create</button>
        </div>
        <div className="admin-form-grid">
          <Field label="Slug" name="slug" />
          <Field label="Year" name="year" defaultValue={new Date().getFullYear()} />
          <Field label="Status" name="status">
            <select name="status" defaultValue="draft">
              <option>draft</option>
              <option>published</option>
              <option>archived</option>
            </select>
          </Field>
          <Field label="Planet mapping" name="bodyKey">
            <select name="bodyKey" defaultValue="none">
              {bodies.map((body) => (
                <option key={body}>{body}</option>
              ))}
            </select>
          </Field>
          <Field label="Order" name="sortOrder" type="number" defaultValue={rows.length + 1} />
          <Check label="Featured" name="featured" />
        </div>
        <LocaleFields locale="vi" values={empty} project />
        <LocaleFields locale="en" values={empty} project />
      </form>
    </>
  );
}

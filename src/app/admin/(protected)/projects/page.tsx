import { and, asc, count, eq, ilike, or } from "drizzle-orm";
import Link from "next/link";
import { projectPlanetMappings, projects, projectTranslations } from "@/db/schema";
import { queryChoice, queryValue, type SearchParams } from "@/features/admin/filters";
import { ListFilters } from "@/features/admin/list-filters";
import {
  AdminLinkButton,
  CountLabel,
  EmptyState,
  PageHeader,
  StatusBadge,
} from "@/features/admin/ui";
import { projectMarkColor } from "@/features/portfolio/editorial-meta";
import { db } from "@/server/db/client";

const statuses = ["all", "draft", "published", "archived"] as const;

const DATA_MARK_LABELS: Record<string, string> = {
  sun: "Amber",
  earth: "Cobalt",
  mars: "Terracotta",
  jupiter: "Ochre",
  saturn: "Brass",
};

function dataMarkLabel(bodyKey: string | null) {
  if (!bodyKey) return "Auto palette";
  return DATA_MARK_LABELS[bodyKey] ?? "Auto palette";
}

export default async function ProjectsAdminPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const query = queryValue(params, "q");
  const status = queryChoice(params, "status", statuses, "all");
  const condition = and(
    status === "all" ? undefined : eq(projects.status, status),
    query
      ? or(ilike(projects.slug, `%${query}%`), ilike(projectTranslations.title, `%${query}%`))
      : undefined,
  );
  const [rows, [totalRow]] = await Promise.all([
    db
      .select({
        id: projects.id,
        slug: projects.slug,
        status: projects.status,
        year: projects.year,
        featured: projects.featured,
        updatedAt: projects.updatedAt,
        title: projectTranslations.title,
        bodyKey: projectPlanetMappings.bodyKey,
      })
      .from(projects)
      .innerJoin(
        projectTranslations,
        and(eq(projectTranslations.projectId, projects.id), eq(projectTranslations.locale, "vi")),
      )
      .leftJoin(projectPlanetMappings, eq(projectPlanetMappings.projectId, projects.id))
      .where(condition)
      .orderBy(asc(projects.sortOrder)),
    db.select({ value: count() }).from(projects),
  ]);
  const total = totalRow?.value ?? 0;
  const hasFilters = Boolean(query || status !== "all");

  return (
    <>
      <PageHeader
        title="Projects"
        actions={
          <AdminLinkButton href="/admin/projects/new" variant="primary" icon="plus">
            New project
          </AdminLinkButton>
        }
      />
      <ListFilters
        searchPlaceholder="Search by title or slug…"
        filters={[
          {
            name: "status",
            label: "Status",
            options: [
              { label: "All statuses", value: "all" },
              { label: "Draft", value: "draft" },
              { label: "Published", value: "published" },
              { label: "Archived", value: "archived" },
            ],
          },
        ]}
      />
      <CountLabel
        filtered={rows.length}
        total={total}
        noun={rows.length === 1 ? "project" : "projects"}
      />
      <div className="admin-list admin-list--projects">
        {rows.length ? (
          rows.map((row, index) => (
            <article className="admin-list-row" key={row.id}>
              <div className="admin-list-row-main">
                <Link className="admin-row-link" href={`/admin/projects/${row.id}`}>
                  <strong>{row.title}</strong>
                  <span>{row.slug}</span>
                </Link>
              </div>
              <div className="admin-list-row-meta">
                <span>{row.year}</span>
                <span className="admin-project-mark">
                  <span
                    className="admin-project-mark-dot"
                    style={{ backgroundColor: projectMarkColor(row.bodyKey, index) }}
                    aria-hidden="true"
                  />
                  {dataMarkLabel(row.bodyKey)}
                </span>
                <span>
                  Updated{" "}
                  {row.updatedAt.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
                {row.featured ? <StatusBadge status="featured" /> : null}
                <StatusBadge status={row.status} />
              </div>
              <div className="admin-row-actions">
                {row.status === "published" ? (
                  <AdminLinkButton
                    href={`/vi/work/${row.slug}`}
                    variant="ghost"
                    icon="external"
                    newTab
                  >
                    Preview
                  </AdminLinkButton>
                ) : null}
                <AdminLinkButton href={`/admin/projects/${row.id}`} icon="edit">
                  Edit
                </AdminLinkButton>
              </div>
            </article>
          ))
        ) : (
          <EmptyState
            icon="projects"
            title={hasFilters ? "No projects match these filters" : "No projects yet"}
            description={
              hasFilters
                ? "Clear or adjust the search and status filters."
                : "Create the first project to add a case study."
            }
            action={
              hasFilters ? undefined : (
                <AdminLinkButton href="/admin/projects/new" variant="primary" icon="plus">
                  New project
                </AdminLinkButton>
              )
            }
          />
        )}
      </div>
    </>
  );
}

import { and, asc, count, eq, like } from "drizzle-orm";
import { mediaAssets, projects } from "@/db/schema";
import { ActionForm, StickySaveBar } from "@/features/admin/action-form";
import { ProjectCoreFields, ProjectLocaleFields } from "@/features/admin/project-fields";
import { FormSection, PageHeader } from "@/features/admin/ui";
import { db } from "@/server/db/client";
import { createProject } from "../../actions";

const emptyLocale = {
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

export default async function NewProjectPage() {
  const [[row], imageAssets] = await Promise.all([
    db.select({ value: count() }).from(projects),
    db
      .select({ id: mediaAssets.id, originalName: mediaAssets.originalName })
      .from(mediaAssets)
      .where(and(eq(mediaAssets.status, "ready"), like(mediaAssets.mimeType, "image/%")))
      .orderBy(asc(mediaAssets.originalName)),
  ]);
  return (
    <>
      <PageHeader
        title="New project"
        breadcrumbs={[{ label: "Projects", href: "/admin/projects" }, { label: "New project" }]}
      />
      <ActionForm action={createProject} trackDirty>
        <nav className="admin-inpage-nav" aria-label="Project form sections">
          <a href="#overview">Overview</a>
          <a href="#vietnamese">Vietnamese</a>
          <a href="#english">English</a>
          <a href="#seo">SEO</a>
        </nav>
        <FormSection
          id="overview"
          title="Overview"
          description="Create the project record and choose how it appears in the editorial portfolio."
        >
          <ProjectCoreFields sortOrder={(row?.value ?? 0) + 1} assets={imageAssets} />
        </FormSection>
        <FormSection
          id="vietnamese"
          title="Vietnamese"
          description="Primary Vietnamese project copy."
        >
          <ProjectLocaleFields locale="vi" values={emptyLocale} includeSeo={false} />
        </FormSection>
        <FormSection
          id="english"
          title="English"
          description="English version of the same project."
        >
          <ProjectLocaleFields locale="en" values={emptyLocale} includeSeo={false} />
        </FormSection>
        <FormSection
          id="seo"
          title="SEO"
          description="Search titles and descriptions for both locales."
        >
          <div className="admin-form-grid">
            <ProjectLocaleFields locale="vi" values={emptyLocale} seoOnly />
            <ProjectLocaleFields locale="en" values={emptyLocale} seoOnly />
          </div>
        </FormSection>
        <StickySaveBar label="Create project" />
      </ActionForm>
    </>
  );
}

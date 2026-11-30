import { and, asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import {
  capabilities,
  capabilityTranslations,
  mediaAssets,
  projectCapabilities,
  projectPlanetMappings,
  projectSectionTranslations,
  projectSections,
  projectTranslations,
  projects,
} from "@/db/schema";
import { ActionForm, Button, StickySaveBar, SubmitButton } from "@/features/admin/action-form";
import { ConfirmDialog } from "@/features/admin/confirm-dialog";
import {
  CheckboxField,
  NumberField,
  SelectField,
  TextAreaField,
  TextField,
} from "@/features/admin/form-fields";
import { AdminIcon } from "@/features/admin/icons";
import { ProjectCoreFields, ProjectLocaleFields } from "@/features/admin/project-fields";
import {
  AdminLinkButton,
  EmptyState,
  FormSection,
  PageHeader,
  StatusBadge,
} from "@/features/admin/ui";
import { db } from "@/server/db/client";
import {
  createProjectSection,
  deleteProject,
  deleteProjectSection,
  setProjectCapabilities,
  updateProject,
  updateProjectSection,
} from "../../actions";

const sectionKinds = ["text", "media", "gallery", "quote", "metrics", "link"] as const;
const sectionKindLabels: Record<(typeof sectionKinds)[number], string> = {
  text: "Text",
  media: "Media",
  gallery: "Gallery",
  quote: "Quote",
  metrics: "Metrics",
  link: "Link",
};

export default async function ProjectEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [
    projectRows,
    translations,
    mappingRows,
    sections,
    sectionTranslationRows,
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
    db
      .select({
        sectionId: projectSectionTranslations.sectionId,
        locale: projectSectionTranslations.locale,
        heading: projectSectionTranslations.heading,
        bodyMarkdown: projectSectionTranslations.bodyMarkdown,
        caption: projectSectionTranslations.caption,
      })
      .from(projectSectionTranslations)
      .innerJoin(projectSections, eq(projectSections.id, projectSectionTranslations.sectionId))
      .where(eq(projectSections.projectId, id)),
    db.select().from(mediaAssets).orderBy(asc(mediaAssets.originalName)),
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
    sectionTranslationRows.map((row) => [`${row.sectionId}:${row.locale}`, row]),
  );
  const assetMap = new Map(assets.map((asset) => [asset.id, asset]));
  const readyAssets = assets.filter((asset) => asset.status === "ready");
  const readyImageAssets = readyAssets.filter((asset) => asset.mimeType.startsWith("image/"));
  const assigned = new Set(assignedRows.map((row) => row.capabilityId));
  const title = localized.vi?.title ?? localized.en?.title ?? project.slug;

  return (
    <>
      <PageHeader
        title={title}
        breadcrumbs={[{ label: "Projects", href: "/admin/projects" }, { label: title }]}
        actions={
          project.status === "published" ? (
            <AdminLinkButton href={`/vi/work/${project.slug}`} icon="external" newTab>
              Preview project
            </AdminLinkButton>
          ) : (
            <Button
              type="button"
              variant="secondary"
              icon="external"
              disabled
              title="Publish the project before opening its public page."
            >
              Preview unavailable
            </Button>
          )
        }
      />
      <nav className="admin-inpage-nav" aria-label="Project editor sections">
        <a href="#overview">Overview</a>
        <a href="#vietnamese">Vietnamese</a>
        <a href="#english">English</a>
        <a href="#capabilities">Skills & technologies</a>
        <a href="#case-study">Case study sections</a>
        <a href="#seo">SEO</a>
        <a href="#danger-zone">Danger zone</a>
      </nav>

      <ActionForm action={updateProject} trackDirty>
        <input type="hidden" name="id" value={project.id} />
        <FormSection
          id="overview"
          title="Overview"
          description="Core publishing state, ordering, cover plate, and data mark."
        >
          <ProjectCoreFields
            slug={project.slug}
            year={project.year}
            status={project.status}
            bodyKey={mappingRows[0]?.bodyKey ?? "none"}
            heroAssetId={project.heroAssetId ?? ""}
            assets={readyImageAssets}
            sortOrder={project.sortOrder}
            featured={project.featured}
          />
        </FormSection>
        <FormSection id="vietnamese" title="Vietnamese" description="Vietnamese project copy.">
          <ProjectLocaleFields locale="vi" values={{ ...localized.vi }} />
        </FormSection>
        <FormSection id="english" title="English" description="English project copy.">
          <ProjectLocaleFields locale="en" values={{ ...localized.en }} />
        </FormSection>
        <FormSection
          id="seo"
          title="SEO"
          description="Search titles and descriptions for both locales."
        >
          <div className="admin-form-grid">
            <ProjectLocaleFields locale="vi" values={{ ...localized.vi }} seoOnly />
            <ProjectLocaleFields locale="en" values={{ ...localized.en }} seoOnly />
          </div>
        </FormSection>
        <StickySaveBar label="Save project" />
      </ActionForm>

      <FormSection
        id="capabilities"
        title="Skills & technologies"
        description="Choose the published capabilities associated with this project."
      >
        {capabilityRows.length ? (
          <ActionForm action={setProjectCapabilities} trackDirty>
            <input type="hidden" name="projectId" value={project.id} />
            <div className="admin-check-grid">
              {capabilityRows.map((item) => (
                <CheckboxField
                  key={item.id}
                  name="capabilityId"
                  value={item.id}
                  label={item.name}
                  description={item.slug}
                  defaultChecked={assigned.has(item.id)}
                  required={false}
                />
              ))}
            </div>
            <div className="admin-editor-actions">
              <span />
              <SubmitButton variant="primary" icon="check" pendingLabel="Saving…">
                Save capabilities
              </SubmitButton>
            </div>
          </ActionForm>
        ) : (
          <EmptyState
            icon="skills"
            title="No capabilities available"
            description="Create skills or technologies first, then return to assign them."
            action={
              <AdminLinkButton href="/admin/capabilities">Manage capabilities</AdminLinkButton>
            }
          />
        )}
      </FormSection>

      <FormSection
        id="case-study"
        title="Case study sections"
        description={`${sections.length} section${sections.length === 1 ? "" : "s"}; each section saves independently.`}
      >
        {sections.length ? (
          <div className="admin-editor-list">
            {sections.map((section) => {
              const vi = sectionLocale.get(`${section.id}:vi`);
              const en = sectionLocale.get(`${section.id}:en`);
              const asset = section.mediaAssetId ? assetMap.get(section.mediaAssetId) : undefined;
              const sectionTitle = vi?.heading || en?.heading || `Section ${section.sortOrder}`;
              return (
                <details className="admin-editor-card admin-project-section" key={section.id}>
                  <summary>
                    <span className="admin-editor-summary">
                      <strong>{sectionTitle}</strong>
                      <span>
                        Order {section.sortOrder} · {sectionKindLabels[section.kind]}
                        {asset ? ` · ${asset.originalName}` : ""}
                      </span>
                    </span>
                    {section.mediaAssetId && !asset ? (
                      <span className="admin-editor-summary-badges">
                        <StatusBadge status="unavailable" />
                      </span>
                    ) : asset && asset.status !== "ready" ? (
                      <span className="admin-editor-summary-badges">
                        <StatusBadge status={asset.status} />
                      </span>
                    ) : null}
                  </summary>
                  <div className="admin-editor-body">
                    <ActionForm action={updateProjectSection} trackDirty>
                      <input type="hidden" name="id" value={section.id} />
                      <input type="hidden" name="projectId" value={project.id} />
                      <SectionFields
                        kind={section.kind}
                        sortOrder={section.sortOrder}
                        mediaAssetId={section.mediaAssetId ?? ""}
                        assets={readyAssets}
                        vi={vi}
                        en={en}
                      />
                      <div className="admin-editor-actions">
                        <ConfirmDialog
                          action={deleteProjectSection}
                          hiddenFields={{ id: section.id, projectId: project.id }}
                          title="Delete this section?"
                          description={`“${sectionTitle}” and both translations will be permanently removed.`}
                          triggerLabel="Delete section"
                          confirmLabel="Delete section"
                        />
                        <SubmitButton variant="primary" icon="check" pendingLabel="Saving section…">
                          Save section
                        </SubmitButton>
                      </div>
                    </ActionForm>
                  </div>
                </details>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon="file"
            title="No case-study sections"
            description="Add the first section below; it will remain a draft until the project is published."
          />
        )}
        <details className="admin-editor-card admin-add-editor">
          <summary>
            <span className="admin-editor-summary">
              <strong>Add case-study section</strong>
              <span>Create bilingual content with optional media.</span>
            </span>
            <span className="admin-disclosure-icon" aria-hidden="true">
              <AdminIcon name="chevron" />
            </span>
          </summary>
          <div className="admin-editor-body">
            <ActionForm action={createProjectSection}>
              <input type="hidden" name="projectId" value={project.id} />
              <SectionFields
                kind="text"
                sortOrder={sections.length + 1}
                mediaAssetId=""
                assets={readyAssets}
              />
              <div className="admin-editor-actions">
                <span />
                <SubmitButton variant="primary" icon="plus" pendingLabel="Adding section…">
                  Add section
                </SubmitButton>
              </div>
            </ActionForm>
          </div>
        </details>
      </FormSection>

      <FormSection
        id="danger-zone"
        title="Danger zone"
        description="Deleting a project also removes its translations, capability links and case-study sections."
        className="admin-danger-zone"
        actions={
          <ConfirmDialog
            action={deleteProject}
            hiddenFields={{ id: project.id }}
            title="Permanently delete this project?"
            description="This action cannot be undone. Type the current project slug to continue."
            triggerLabel="Delete project"
            confirmLabel="Delete project"
            requiredText={project.slug}
            requiredTextLabel="Type this project slug to confirm"
          />
        }
      >
        <p className="admin-muted-copy">
          Public links to this project will stop working immediately after deletion.
        </p>
      </FormSection>
    </>
  );
}

type AssetOption = { id: string; originalName: string };
type SectionTranslation = { heading: string; bodyMarkdown: string; caption: string } | undefined;

function SectionFields({
  kind,
  sortOrder,
  mediaAssetId,
  assets,
  vi,
  en,
}: {
  kind: (typeof sectionKinds)[number];
  sortOrder: number;
  mediaAssetId: string;
  assets: AssetOption[];
  vi?: SectionTranslation;
  en?: SectionTranslation;
}) {
  return (
    <>
      <div className="admin-form-grid admin-form-grid--three">
        <SelectField label="Section type" name="kind" defaultValue={kind}>
          {sectionKinds.map((value) => (
            <option value={value} key={value}>
              {sectionKindLabels[value]}
            </option>
          ))}
        </SelectField>
        <NumberField label="Order" name="sortOrder" defaultValue={sortOrder} />
        <SelectField
          label="Media"
          name="mediaAssetId"
          description="Only verified, ready assets can be selected."
          required={false}
          defaultValue={mediaAssetId}
        >
          <option value="">No media</option>
          {assets.map((asset) => (
            <option value={asset.id} key={asset.id}>
              {asset.originalName}
            </option>
          ))}
        </SelectField>
      </div>
      {(["vi", "en"] as const).map((locale) => {
        const values = locale === "vi" ? vi : en;
        return (
          <div className="admin-locale-block" key={locale}>
            <h3>{locale === "vi" ? "Vietnamese" : "English"}</h3>
            <div className="admin-form-grid">
              <TextField
                label="Heading"
                name={`${locale}.heading`}
                required={false}
                defaultValue={values?.heading}
              />
              <TextAreaField
                label="Body (Markdown)"
                name={`${locale}.bodyMarkdown`}
                description="Raw HTML is not rendered on the public page."
                required={false}
                defaultValue={values?.bodyMarkdown}
                rows={7}
              />
              <TextField
                label="Caption"
                name={`${locale}.caption`}
                required={false}
                defaultValue={values?.caption}
              />
            </div>
          </div>
        );
      })}
    </>
  );
}

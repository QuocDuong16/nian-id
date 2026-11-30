import { and, asc, count, eq, ilike, or } from "drizzle-orm";
import { capabilities, capabilityTranslations } from "@/db/schema";
import { ActionForm, SubmitButton } from "@/features/admin/action-form";
import { ConfirmDialog } from "@/features/admin/confirm-dialog";
import { queryChoice, queryValue, type SearchParams } from "@/features/admin/filters";
import {
  CheckboxField,
  NumberField,
  SelectField,
  TextAreaField,
  TextField,
} from "@/features/admin/form-fields";
import { AdminIcon } from "@/features/admin/icons";
import { ListFilters } from "@/features/admin/list-filters";
import { CountLabel, EmptyState, PageHeader, StatusBadge } from "@/features/admin/ui";
import { db } from "@/server/db/client";
import { createCapability, deleteCapability, updateCapability } from "../actions";

const kinds = ["all", "skill", "technology"] as const;
const visibility = ["all", "published", "hidden"] as const;

export default async function CapabilitiesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const query = queryValue(params, "q");
  const kind = queryChoice(params, "kind", kinds, "all");
  const visible = queryChoice(params, "visibility", visibility, "all");
  const condition = and(
    kind === "all" ? undefined : eq(capabilities.kind, kind),
    visible === "all" ? undefined : eq(capabilities.published, visible === "published"),
    query
      ? or(ilike(capabilities.slug, `%${query}%`), ilike(capabilityTranslations.name, `%${query}%`))
      : undefined,
  );
  const [items, translations, [totalRow]] = await Promise.all([
    db
      .select({
        id: capabilities.id,
        slug: capabilities.slug,
        kind: capabilities.kind,
        sortOrder: capabilities.sortOrder,
        published: capabilities.published,
        viName: capabilityTranslations.name,
      })
      .from(capabilities)
      .innerJoin(
        capabilityTranslations,
        and(
          eq(capabilityTranslations.capabilityId, capabilities.id),
          eq(capabilityTranslations.locale, "vi"),
        ),
      )
      .where(condition)
      .orderBy(asc(capabilities.sortOrder)),
    db.select().from(capabilityTranslations),
    db.select({ value: count() }).from(capabilities),
  ]);
  const localized = new Map(translations.map((row) => [`${row.capabilityId}:${row.locale}`, row]));
  const total = totalRow?.value ?? 0;
  const hasFilters = Boolean(query || kind !== "all" || visible !== "all");

  return (
    <>
      <PageHeader title="Skills & technologies" />
      <ListFilters
        searchPlaceholder="Search by name or slug…"
        filters={[
          {
            name: "kind",
            label: "Kind",
            options: [
              { label: "All kinds", value: "all" },
              { label: "Skills", value: "skill" },
              { label: "Technologies", value: "technology" },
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
        noun={items.length === 1 ? "capability" : "capabilities"}
      />
      <div className="admin-editor-list">
        {items.length ? (
          items.map((item) => {
            const vi = localized.get(`${item.id}:vi`);
            const en = localized.get(`${item.id}:en`);
            return (
              <details className="admin-editor-card" key={item.id}>
                <summary>
                  <span className="admin-editor-summary">
                    <strong>{item.viName}</strong>
                    <span>
                      {item.kind === "skill" ? "Skill" : "Technology"} · {item.slug} · Order{" "}
                      {item.sortOrder}
                    </span>
                  </span>
                  <span className="admin-editor-summary-badges">
                    <StatusBadge status={item.published ? "visible" : "hidden"} />
                  </span>
                </summary>
                <div className="admin-editor-body">
                  <ActionForm action={updateCapability} trackDirty>
                    <input type="hidden" name="id" value={item.id} />
                    <CapabilityFields
                      slug={item.slug}
                      kind={item.kind}
                      sortOrder={item.sortOrder}
                      published={item.published}
                      vi={vi}
                      en={en}
                    />
                    <div className="admin-editor-actions">
                      <ConfirmDialog
                        action={deleteCapability}
                        hiddenFields={{ id: item.id }}
                        title="Delete this capability?"
                        description={`“${item.viName}” will be removed from every linked project.`}
                        confirmLabel="Delete capability"
                      />
                      <SubmitButton variant="primary" icon="check" pendingLabel="Saving…">
                        Save capability
                      </SubmitButton>
                    </div>
                  </ActionForm>
                </div>
              </details>
            );
          })
        ) : (
          <EmptyState
            icon="skills"
            title={hasFilters ? "No capabilities match" : "No capabilities yet"}
            description={
              hasFilters
                ? "Clear or adjust the search filters."
                : "Add a skill or technology using the form below."
            }
          />
        )}
      </div>
      <details className="admin-create-panel">
        <summary>
          <span className="admin-editor-summary">
            <strong>Add capability</strong>
            <span>Create a bilingual skill or technology.</span>
          </span>
          <span className="admin-disclosure-icon" aria-hidden="true">
            <AdminIcon name="chevron" />
          </span>
        </summary>
        <div className="admin-create-panel-body">
          <ActionForm action={createCapability}>
            <CapabilityFields sortOrder={total + 1} published />
            <div className="admin-editor-actions">
              <span />
              <SubmitButton variant="primary" icon="plus" pendingLabel="Creating…">
                Create capability
              </SubmitButton>
            </div>
          </ActionForm>
        </div>
      </details>
    </>
  );
}

type LocalizedCapability = { name: string; description: string } | undefined;

function CapabilityFields({
  slug = "",
  kind = "skill",
  sortOrder,
  published = false,
  vi,
  en,
}: {
  slug?: string;
  kind?: "skill" | "technology";
  sortOrder: number;
  published?: boolean;
  vi?: LocalizedCapability;
  en?: LocalizedCapability;
}) {
  return (
    <>
      <div className="admin-form-grid admin-form-grid--three">
        <TextField label="Slug" name="slug" defaultValue={slug} autoComplete="off" />
        <SelectField label="Kind" name="kind" defaultValue={kind}>
          <option value="skill">Skill</option>
          <option value="technology">Technology</option>
        </SelectField>
        <NumberField label="Order" name="sortOrder" defaultValue={sortOrder} />
        <CheckboxField
          label="Published"
          description="Visible on the public portfolio."
          name="published"
          defaultChecked={published}
          required={false}
        />
      </div>
      {(["vi", "en"] as const).map((locale) => {
        const values = locale === "vi" ? vi : en;
        return (
          <div className="admin-locale-block" key={locale}>
            <h3>{locale === "vi" ? "Vietnamese" : "English"}</h3>
            <div className="admin-form-grid">
              <TextField label="Name" name={`${locale}.name`} defaultValue={values?.name} />
              <TextAreaField
                label="Description"
                name={`${locale}.description`}
                required={false}
                defaultValue={values?.description}
                rows={3}
              />
            </div>
          </div>
        );
      })}
    </>
  );
}

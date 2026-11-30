import { and, asc, count, eq, ilike, or } from "drizzle-orm";
import { socialLinks } from "@/db/schema";
import { ActionForm, SubmitButton } from "@/features/admin/action-form";
import { ConfirmDialog } from "@/features/admin/confirm-dialog";
import { queryChoice, queryValue, type SearchParams } from "@/features/admin/filters";
import { CheckboxField, NumberField, TextField } from "@/features/admin/form-fields";
import { AdminIcon } from "@/features/admin/icons";
import { ListFilters } from "@/features/admin/list-filters";
import { CountLabel, EmptyState, PageHeader, StatusBadge } from "@/features/admin/ui";
import { db } from "@/server/db/client";
import { createSocial, deleteSocial, updateSocial } from "../actions";

const visibility = ["all", "published", "hidden"] as const;

export default async function SocialsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const query = queryValue(params, "q");
  const visible = queryChoice(params, "visibility", visibility, "all");
  const condition = and(
    visible === "all" ? undefined : eq(socialLinks.published, visible === "published"),
    query
      ? or(
          ilike(socialLinks.platform, `%${query}%`),
          ilike(socialLinks.label, `%${query}%`),
          ilike(socialLinks.url, `%${query}%`),
        )
      : undefined,
  );
  const [items, [totalRow]] = await Promise.all([
    db.select().from(socialLinks).where(condition).orderBy(asc(socialLinks.sortOrder)),
    db.select({ value: count() }).from(socialLinks),
  ]);
  const total = totalRow?.value ?? 0;
  const hasFilters = Boolean(query || visible !== "all");

  return (
    <>
      <PageHeader title="Social links" />
      <ListFilters
        searchPlaceholder="Search platform, label or URL…"
        filters={[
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
        noun={items.length === 1 ? "link" : "links"}
      />
      <div className="admin-editor-list">
        {items.length ? (
          items.map((item) => (
            <details className="admin-editor-card" key={item.id}>
              <summary>
                <span className="admin-editor-summary">
                  <strong>{item.label}</strong>
                  <span>
                    {item.platform} · {item.url}
                  </span>
                </span>
                <span className="admin-editor-summary-badges">
                  <StatusBadge status={item.published ? "visible" : "hidden"} />
                </span>
              </summary>
              <div className="admin-editor-body">
                <ActionForm action={updateSocial} trackDirty>
                  <input type="hidden" name="id" value={item.id} />
                  <SocialFields
                    platform={item.platform}
                    label={item.label}
                    url={item.url}
                    sortOrder={item.sortOrder}
                    published={item.published}
                  />
                  <div className="admin-editor-actions">
                    <ConfirmDialog
                      action={deleteSocial}
                      hiddenFields={{ id: item.id }}
                      title="Delete this social link?"
                      description={`“${item.label}” will disappear from the public portfolio.`}
                      confirmLabel="Delete link"
                    />
                    <SubmitButton variant="primary" icon="check" pendingLabel="Saving…">
                      Save link
                    </SubmitButton>
                  </div>
                </ActionForm>
              </div>
            </details>
          ))
        ) : (
          <EmptyState
            icon="socials"
            title={hasFilters ? "No social links match" : "No social links yet"}
            description={
              hasFilters
                ? "Clear or adjust the filters."
                : "Add your first social or contact link below."
            }
          />
        )}
      </div>
      <details className="admin-create-panel">
        <summary>
          <span className="admin-editor-summary">
            <strong>Add social link</strong>
            <span>Add a social or contact link to the public site.</span>
          </span>
          <span className="admin-disclosure-icon" aria-hidden="true">
            <AdminIcon name="chevron" />
          </span>
        </summary>
        <div className="admin-create-panel-body">
          <ActionForm action={createSocial}>
            <SocialFields sortOrder={total + 1} published />
            <div className="admin-editor-actions">
              <span />
              <SubmitButton variant="primary" icon="plus" pendingLabel="Adding…">
                Add link
              </SubmitButton>
            </div>
          </ActionForm>
        </div>
      </details>
    </>
  );
}

function SocialFields({
  platform = "",
  label = "",
  url = "",
  sortOrder,
  published = false,
}: {
  platform?: string;
  label?: string;
  url?: string;
  sortOrder: number;
  published?: boolean;
}) {
  return (
    <div className="admin-form-grid admin-form-grid--three">
      <TextField label="Platform" name="platform" placeholder="github" defaultValue={platform} />
      <TextField label="Label" name="label" placeholder="GitHub" defaultValue={label} />
      <TextField
        label="URL / mailto"
        name="url"
        type="url"
        placeholder="https://… or mailto:…"
        autoComplete="url"
        defaultValue={url}
      />
      <NumberField label="Order" name="sortOrder" defaultValue={sortOrder} />
      <CheckboxField
        label="Published"
        description="Visible on the public portfolio."
        name="published"
        defaultChecked={published}
        required={false}
      />
    </div>
  );
}

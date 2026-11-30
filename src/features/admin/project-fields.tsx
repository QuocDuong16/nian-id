import { CheckboxField, NumberField, SelectField, TextAreaField, TextField } from "./form-fields";

const dataMarkOptions = [
  { value: "none", label: "Auto palette" },
  { value: "sun", label: "Amber" },
  { value: "earth", label: "Cobalt" },
  { value: "mars", label: "Terracotta" },
  { value: "jupiter", label: "Ochre" },
  { value: "saturn", label: "Brass" },
] as const;

const activeMarkValues = new Set<string>(dataMarkOptions.map((option) => option.value));

type ProjectLocaleValues = {
  title?: string;
  category?: string;
  shortSummary?: string;
  role?: string;
  focus?: string;
  statusLabel?: string;
  orbitLabel?: string;
  description?: string;
  highlight?: string;
  seoTitle?: string;
  seoDescription?: string;
};

export function ProjectCoreFields({
  slug = "",
  year = new Date().getFullYear(),
  status = "draft",
  bodyKey = "none",
  heroAssetId = "",
  assets = [],
  sortOrder,
  featured = false,
}: {
  slug?: string;
  year?: string | number;
  status?: "draft" | "published" | "archived";
  bodyKey?: string;
  heroAssetId?: string;
  assets?: Array<{ id: string; originalName: string }>;
  sortOrder: number;
  featured?: boolean;
}) {
  return (
    <div className="admin-form-grid admin-form-grid--three">
      <TextField
        label="Slug"
        name="slug"
        placeholder="project-slug"
        description="Lowercase letters, numbers and hyphens. Used in the public URL."
        autoComplete="off"
        defaultValue={slug}
      />
      <TextField label="Year" name="year" autoComplete="off" defaultValue={year} />
      <SelectField label="Status" name="status" defaultValue={status}>
        <option value="draft">Draft</option>
        <option value="published">Published</option>
        <option value="archived">Archived</option>
      </SelectField>
      <SelectField
        label="Data mark"
        name="bodyKey"
        description="Color mark assigned to this project in the index and essay."
        defaultValue={bodyKey}
      >
        {dataMarkOptions.map((option) => (
          <option value={option.value} key={option.value}>
            {option.label}
          </option>
        ))}
        {!activeMarkValues.has(bodyKey) ? (
          <option value={bodyKey}>{`Legacy (${bodyKey}) — auto palette`}</option>
        ) : null}
      </SelectField>
      <SelectField
        label="Cover image"
        name="heroAssetId"
        description="Optional ready image for the index preview plate and essay hero."
        required={false}
        defaultValue={heroAssetId}
      >
        <option value="">Default editorial plate</option>
        {assets.map((asset) => (
          <option value={asset.id} key={asset.id}>
            {asset.originalName}
          </option>
        ))}
      </SelectField>
      <NumberField label="Order" name="sortOrder" defaultValue={sortOrder} />
      <CheckboxField
        label="Featured project"
        description="Shows a Featured badge in the admin project list (does not affect public order)."
        name="featured"
        defaultChecked={featured}
        required={false}
      />
    </div>
  );
}

export function ProjectLocaleFields({
  locale,
  values,
  seoOnly = false,
}: {
  locale: "vi" | "en";
  values: ProjectLocaleValues;
  includeSeo?: boolean;
  seoOnly?: boolean;
}) {
  const language = locale === "vi" ? "Vietnamese" : "English";
  if (seoOnly) {
    return (
      <div className="admin-seo-locale">
        <h3>{language}</h3>
        <TextField
          label="SEO title"
          name={`${locale}.seoTitle`}
          description="Shown in browser tabs and search results."
          defaultValue={values.seoTitle}
        />
        <TextAreaField
          label="SEO description"
          name={`${locale}.seoDescription`}
          description="Summary used in search results and link previews."
          defaultValue={values.seoDescription}
          rows={3}
        />
      </div>
    );
  }

  return (
    <div className="admin-form-grid">
      <TextField label="Title" name={`${locale}.title`} defaultValue={values.title} />
      <TextField label="Category" name={`${locale}.category`} defaultValue={values.category} />
      <TextAreaField
        label="Short summary"
        name={`${locale}.shortSummary`}
        description="One-line summary shown in the public index ledger."
        defaultValue={values.shortSummary}
        rows={3}
      />
      <TextField label="Role" name={`${locale}.role`} defaultValue={values.role} />
      <TextField label="Focus" name={`${locale}.focus`} defaultValue={values.focus} />
      <TextField
        label="Status label"
        name={`${locale}.statusLabel`}
        defaultValue={values.statusLabel}
      />
      <TextField
        label="Plate note"
        name={`${locale}.orbitLabel`}
        defaultValue={values.orbitLabel}
      />
      <TextAreaField
        label="Description"
        name={`${locale}.description`}
        defaultValue={values.description}
        rows={6}
      />
      <TextAreaField
        label="Highlight"
        name={`${locale}.highlight`}
        defaultValue={values.highlight}
        rows={4}
      />
    </div>
  );
}

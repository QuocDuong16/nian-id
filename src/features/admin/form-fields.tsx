import type { ReactNode } from "react";

export function Field({
  label,
  name,
  defaultValue = "",
  type = "text",
  required = true,
  children,
}: {
  label: string;
  name: string;
  defaultValue?: string | number | undefined;
  type?: string;
  required?: boolean;
  children?: ReactNode;
}) {
  return (
    <label className="admin-field">
      <span>{label}</span>
      {children ?? (
        <input name={name} type={type} defaultValue={defaultValue} required={required} />
      )}
    </label>
  );
}

export function TextArea({
  label,
  name,
  defaultValue = "",
  rows = 4,
}: {
  label: string;
  name: string;
  defaultValue?: string | undefined;
  rows?: number;
}) {
  return (
    <label className="admin-field admin-field-wide">
      <span>{label}</span>
      <textarea name={name} defaultValue={defaultValue} rows={rows} required />
    </label>
  );
}

export function Check({
  label,
  name,
  defaultChecked = false,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="admin-check">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} /> <span>{label}</span>
    </label>
  );
}

export function LocaleFields({
  locale,
  values,
  project = false,
}: {
  locale: "vi" | "en";
  project?: boolean;
  values: Record<string, string | undefined>;
}) {
  if (project)
    return (
      <fieldset className="locale-fields">
        <legend>{locale.toUpperCase()}</legend>
        <div className="admin-form-grid">
          <Field label="Title" name={`${locale}.title`} defaultValue={values.title} />
          <Field label="Category" name={`${locale}.category`} defaultValue={values.category} />
          <Field
            label="Short summary"
            name={`${locale}.shortSummary`}
            defaultValue={values.shortSummary}
          />
          <Field label="Role" name={`${locale}.role`} defaultValue={values.role} />
          <Field label="Focus" name={`${locale}.focus`} defaultValue={values.focus} />
          <Field
            label="Status label"
            name={`${locale}.statusLabel`}
            defaultValue={values.statusLabel}
          />
          <Field
            label="Orbit label"
            name={`${locale}.orbitLabel`}
            defaultValue={values.orbitLabel}
          />
          <TextArea
            label="Description"
            name={`${locale}.description`}
            defaultValue={values.description}
          />
          <TextArea
            label="Highlight"
            name={`${locale}.highlight`}
            defaultValue={values.highlight}
          />
          <Field label="SEO title" name={`${locale}.seoTitle`} defaultValue={values.seoTitle} />
          <TextArea
            label="SEO description"
            name={`${locale}.seoDescription`}
            defaultValue={values.seoDescription}
            rows={2}
          />
        </div>
      </fieldset>
    );
  return null;
}

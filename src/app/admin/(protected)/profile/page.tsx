import { asc } from "drizzle-orm";
import {
  aboutPages,
  aboutStats,
  aboutTranslations,
  profileTranslations,
  profiles,
} from "@/db/schema";
import { ActionForm, SubmitButton } from "@/features/admin/action-form";
import { ConfirmDialog } from "@/features/admin/confirm-dialog";
import { CheckboxField, NumberField, TextAreaField, TextField } from "@/features/admin/form-fields";
import { EmptyState, FormSection, PageHeader } from "@/features/admin/ui";
import { db } from "@/server/db/client";
import { createAboutStat, deleteAboutStat, updateAbout, updateProfile } from "../actions";

export default async function ProfileAdminPage() {
  const [profileRows, translations, aboutRows, aboutTranslationRows, stats] = await Promise.all([
    db.select().from(profiles).limit(1),
    db.select().from(profileTranslations),
    db.select().from(aboutPages).limit(1),
    db.select().from(aboutTranslations),
    db.select().from(aboutStats).orderBy(asc(aboutStats.sortOrder)),
  ]);
  const profile = profileRows[0];
  const about = aboutRows[0];
  const t = Object.fromEntries(translations.map((row) => [row.locale, row]));
  const a = Object.fromEntries(aboutTranslationRows.map((row) => [row.locale, row]));

  return (
    <>
      <PageHeader title="Profile & About" />
      {!profile || !about ? (
        <section className="admin-card">
          <EmptyState
            icon="warning"
            title="Profile content is missing"
            description="Run the database seed before editing Profile & About content."
          />
        </section>
      ) : (
        <>
          <ActionForm action={updateProfile} trackDirty>
            <input type="hidden" name="id" value={profile.id} />
            <FormSection
              title="Identity & hero"
              description="Contact details, availability, masthead colophon, and bilingual hero copy."
              actions={
                <SubmitButton variant="primary" icon="check" pendingLabel="Saving profile…">
                  Save profile
                </SubmitButton>
              }
            >
              <div className="admin-form-grid admin-form-grid--three">
                <TextField
                  label="Email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  defaultValue={profile.email}
                />
                <TextField
                  label="Location"
                  name="location"
                  autoComplete="address-level2"
                  defaultValue={profile.location}
                />
                <TextField
                  label="Timezone"
                  name="timezone"
                  placeholder="UTC+7"
                  autoComplete="off"
                  defaultValue={profile.timezone}
                />
                <CheckboxField
                  label="Accepting work"
                  description="Show the availability state on the public portfolio."
                  name="acceptingWork"
                  defaultChecked={profile.acceptingWork}
                  required={false}
                />
              </div>
              {(["vi", "en"] as const).map((locale) => (
                <div className="admin-locale-block" key={locale}>
                  <h3>{locale === "vi" ? "Vietnamese" : "English"}</h3>
                  <div className="admin-form-grid">
                    <TextField
                      label="Display name"
                      name={`${locale}.displayName`}
                      autoComplete="name"
                      defaultValue={t[locale]?.displayName}
                    />
                    <TextField
                      label="Professional title"
                      name={`${locale}.professionalTitle`}
                      defaultValue={t[locale]?.professionalTitle}
                    />
                    <TextField
                      label="Availability label"
                      name={`${locale}.availabilityLabel`}
                      defaultValue={t[locale]?.availabilityLabel}
                    />
                    <TextField
                      label="Colophon tag"
                      name={`${locale}.heroEyebrow`}
                      defaultValue={t[locale]?.heroEyebrow}
                    />
                    <TextField
                      label="Hero title"
                      name={`${locale}.heroTitle`}
                      defaultValue={t[locale]?.heroTitle}
                    />
                    <TextField
                      label="Hero accent"
                      name={`${locale}.heroAccent`}
                      defaultValue={t[locale]?.heroAccent}
                    />
                    <TextAreaField
                      label="Hero introduction"
                      name={`${locale}.heroIntro`}
                      defaultValue={t[locale]?.heroIntro}
                      rows={4}
                    />
                    <TextField
                      label="SEO title"
                      name={`${locale}.seoTitle`}
                      defaultValue={t[locale]?.seoTitle}
                    />
                    <TextAreaField
                      label="SEO description"
                      name={`${locale}.seoDescription`}
                      defaultValue={t[locale]?.seoDescription}
                      rows={3}
                    />
                  </div>
                </div>
              ))}
            </FormSection>
          </ActionForm>

          <ActionForm action={updateAbout} trackDirty>
            <input type="hidden" name="id" value={about.id} />
            <FormSection
              title="About modal"
              description="Long-form bilingual introduction shown in the public About modal."
              actions={
                <SubmitButton variant="primary" icon="check" pendingLabel="Saving about…">
                  Save about
                </SubmitButton>
              }
            >
              {(["vi", "en"] as const).map((locale) => (
                <div className="admin-locale-block" key={locale}>
                  <h3>{locale === "vi" ? "Vietnamese" : "English"}</h3>
                  <div className="admin-form-grid">
                    <TextField
                      label="Subtitle"
                      name={`${locale}.eyebrow`}
                      defaultValue={a[locale]?.eyebrow}
                    />
                    <TextField
                      label="Heading"
                      name={`${locale}.heading`}
                      defaultValue={a[locale]?.heading}
                    />
                    <TextAreaField
                      label="Lead"
                      name={`${locale}.lead`}
                      defaultValue={a[locale]?.lead}
                      rows={4}
                    />
                    <TextAreaField
                      label="Body (Markdown)"
                      name={`${locale}.bodyMarkdown`}
                      description="Markdown is rendered without raw HTML on the public page."
                      defaultValue={a[locale]?.bodyMarkdown}
                      rows={10}
                    />
                    <TextAreaField
                      label="Quote"
                      name={`${locale}.quote`}
                      defaultValue={a[locale]?.quote}
                      rows={3}
                    />
                  </div>
                </div>
              ))}
            </FormSection>
          </ActionForm>

          <FormSection
            title="About stats"
            description={`${stats.length} metric${stats.length === 1 ? "" : "s"} shown in the About modal.`}
          >
            {stats.length ? (
              <div className="admin-list">
                {stats.map((stat) => (
                  <div className="admin-list-row" key={stat.id}>
                    <div className="admin-list-row-main">
                      <div className="admin-row-static">
                        <strong>{stat.value}</strong>
                        <span>Order {stat.sortOrder}</span>
                      </div>
                    </div>
                    <div className="admin-list-row-meta">
                      <span>{stat.labelVi}</span>
                      <span>{stat.labelEn}</span>
                    </div>
                    <div className="admin-row-actions">
                      <ConfirmDialog
                        action={deleteAboutStat}
                        hiddenFields={{ id: stat.id }}
                        title="Delete this stat?"
                        description={`“${stat.value} — ${stat.labelVi}” will be removed from the About modal.`}
                        confirmLabel="Delete stat"
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon="skills"
                title="No stats yet"
                description="Add a metric to display in the About modal."
              />
            )}
            <ActionForm action={createAboutStat} className="admin-create-inline">
              <input type="hidden" name="aboutPageId" value={about.id} />
              <div className="admin-form-grid admin-form-grid--three">
                <TextField label="Value" name="value" placeholder="05" />
                <TextField label="Vietnamese label" name="labelVi" />
                <TextField label="English label" name="labelEn" />
                <NumberField label="Order" name="sortOrder" defaultValue={stats.length + 1} />
              </div>
              <div className="admin-editor-actions">
                <span />
                <SubmitButton variant="primary" icon="plus" pendingLabel="Adding…">
                  Add stat
                </SubmitButton>
              </div>
            </ActionForm>
          </FormSection>
        </>
      )}
    </>
  );
}

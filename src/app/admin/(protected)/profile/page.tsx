import { asc } from "drizzle-orm";
import {
  aboutPages,
  aboutStats,
  aboutTranslations,
  profileTranslations,
  profiles,
} from "@/db/schema";
import { Check, Field, TextArea } from "@/features/admin/form-fields";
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
  if (!profile || !about) return <p>Run the seed before editing content.</p>;
  const t = Object.fromEntries(translations.map((row) => [row.locale, row]));
  const a = Object.fromEntries(aboutTranslationRows.map((row) => [row.locale, row]));
  return (
    <>
      <header className="admin-heading">
        <div>
          <p>CONTENT</p>
          <h1>Profile & About</h1>
        </div>
      </header>
      <form className="admin-card admin-form" action={updateProfile}>
        <input type="hidden" name="id" value={profile.id} />
        <div className="admin-card-head">
          <h2>Identity & hero</h2>
          <button className="admin-primary">Save profile</button>
        </div>
        <div className="admin-form-grid">
          <Field label="Email" name="email" type="email" defaultValue={profile.email} />
          <Field label="Location" name="location" defaultValue={profile.location} />
          <Field label="Timezone" name="timezone" defaultValue={profile.timezone} />
          <Check
            label="Accepting work"
            name="acceptingWork"
            defaultChecked={profile.acceptingWork}
          />
        </div>
        {(["vi", "en"] as const).map((locale) => (
          <fieldset className="locale-fields" key={locale}>
            <legend>{locale.toUpperCase()}</legend>
            <div className="admin-form-grid">
              <Field
                label="Display name"
                name={`${locale}.displayName`}
                defaultValue={t[locale]?.displayName}
              />
              <Field
                label="Professional title"
                name={`${locale}.professionalTitle`}
                defaultValue={t[locale]?.professionalTitle}
              />
              <Field
                label="Availability"
                name={`${locale}.availabilityLabel`}
                defaultValue={t[locale]?.availabilityLabel}
              />
              <Field
                label="Hero eyebrow"
                name={`${locale}.heroEyebrow`}
                defaultValue={t[locale]?.heroEyebrow}
              />
              <Field
                label="Hero title"
                name={`${locale}.heroTitle`}
                defaultValue={t[locale]?.heroTitle}
              />
              <Field
                label="Hero accent"
                name={`${locale}.heroAccent`}
                defaultValue={t[locale]?.heroAccent}
              />
              <TextArea
                label="Hero intro"
                name={`${locale}.heroIntro`}
                defaultValue={t[locale]?.heroIntro}
              />
              <Field
                label="SEO title"
                name={`${locale}.seoTitle`}
                defaultValue={t[locale]?.seoTitle}
              />
              <TextArea
                label="SEO description"
                name={`${locale}.seoDescription`}
                defaultValue={t[locale]?.seoDescription}
                rows={2}
              />
            </div>
          </fieldset>
        ))}
      </form>
      <form className="admin-card admin-form" action={updateAbout}>
        <input type="hidden" name="id" value={about.id} />
        <div className="admin-card-head">
          <h2>About page</h2>
          <button className="admin-primary">Save about</button>
        </div>
        {(["vi", "en"] as const).map((locale) => (
          <fieldset className="locale-fields" key={locale}>
            <legend>{locale.toUpperCase()}</legend>
            <div className="admin-form-grid">
              <Field label="Eyebrow" name={`${locale}.eyebrow`} defaultValue={a[locale]?.eyebrow} />
              <Field label="Heading" name={`${locale}.heading`} defaultValue={a[locale]?.heading} />
              <TextArea label="Lead" name={`${locale}.lead`} defaultValue={a[locale]?.lead} />
              <TextArea
                label="Body (Markdown)"
                name={`${locale}.bodyMarkdown`}
                defaultValue={a[locale]?.bodyMarkdown}
                rows={8}
              />
              <TextArea
                label="Quote"
                name={`${locale}.quote`}
                defaultValue={a[locale]?.quote}
                rows={2}
              />
            </div>
          </fieldset>
        ))}
      </form>
      <section className="admin-card">
        <h2>About stats</h2>
        <div className="admin-list">
          {stats.map((stat) => (
            <div className="admin-list-row" key={stat.id}>
              <strong>{stat.value}</strong>
              <span>
                {stat.labelVi} / {stat.labelEn}
              </span>
              <form action={deleteAboutStat}>
                <input type="hidden" name="id" value={stat.id} />
                <button className="admin-danger">Delete</button>
              </form>
            </div>
          ))}
        </div>
        <form className="admin-form admin-inline-form" action={createAboutStat}>
          <input type="hidden" name="aboutPageId" value={about.id} />
          <Field label="Value" name="value" />
          <Field label="Label VI" name="labelVi" />
          <Field label="Label EN" name="labelEn" />
          <Field label="Order" name="sortOrder" type="number" defaultValue={stats.length + 1} />
          <button className="admin-primary">Add stat</button>
        </form>
      </section>
    </>
  );
}

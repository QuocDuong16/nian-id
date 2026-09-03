import { count, eq } from "drizzle-orm";
import Link from "next/link";
import { contactMessages, mediaAssets, projects } from "@/db/schema";
import { AdminIcon, type AdminIconName } from "@/features/admin/icons";
import { AdminLinkButton, FormSection, PageHeader } from "@/features/admin/ui";
import { db } from "@/server/db/client";

export default async function AdminDashboard() {
  const [[projectCount], [draftCount], [messageCount], [mediaCount]] = await Promise.all([
    db.select({ value: count() }).from(projects),
    db.select({ value: count() }).from(projects).where(eq(projects.status, "draft")),
    db.select({ value: count() }).from(contactMessages).where(eq(contactMessages.status, "new")),
    db.select({ value: count() }).from(mediaAssets).where(eq(mediaAssets.status, "ready")),
  ]);

  const metrics: Array<{
    href: string;
    icon: AdminIconName;
    label: string;
    value: number;
    hint: string;
  }> = [
    {
      href: "/admin/projects",
      icon: "projects",
      label: "Projects",
      value: projectCount?.value ?? 0,
      hint: `${draftCount?.value ?? 0} in draft`,
    },
    {
      href: "/admin/messages?status=new",
      icon: "inbox",
      label: "New messages",
      value: messageCount?.value ?? 0,
      hint: "waiting for a reply",
    },
    {
      href: "/admin/media?status=ready",
      icon: "media",
      label: "Ready assets",
      value: mediaCount?.value ?? 0,
      hint: "safe to embed",
    },
  ];

  const quickActions: Array<{
    href: string;
    icon: AdminIconName;
    title: string;
    description: string;
  }> = [
    {
      href: "/admin/projects/new",
      icon: "plus",
      title: "Create a project",
      description: "Draft a bilingual case study and map it to a celestial body.",
    },
    {
      href: "/admin/media",
      icon: "media",
      title: "Upload media",
      description: "Presigned uploads with MIME, size and magic-byte checks.",
    },
    {
      href: "/admin/messages?status=new",
      icon: "inbox",
      title: "Review the inbox",
      description: "New contact messages land here and in your Telegram chat.",
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Control room"
        title="Overview"
        actions={
          <AdminLinkButton href="/vi" icon="external" newTab>
            Open portfolio
          </AdminLinkButton>
        }
      />
      <section className="admin-metrics">
        {metrics.map((metric) => (
          <Link className="admin-metric-card" href={metric.href} key={metric.label}>
            <div className="admin-metric-top">
              <span className="admin-metric-icon">
                <AdminIcon name={metric.icon} />
              </span>
              <span className="admin-metric-label">{metric.label}</span>
            </div>
            <strong>{metric.value}</strong>
            <small>{metric.hint}</small>
          </Link>
        ))}
      </section>
      <section className="admin-quick-grid" aria-label="Quick actions">
        {quickActions.map((action) => (
          <Link className="admin-quick-card" href={action.href} key={action.href}>
            <span className="admin-quick-icon">
              <AdminIcon name={action.icon} />
            </span>
            <strong>{action.title}</strong>
            <span>{action.description}</span>
          </Link>
        ))}
      </section>
      <FormSection
        title="Publishing flow"
        description="A short reminder of how CMS changes reach the live portfolio."
      >
        <ol className="admin-flow-steps">
          <li>
            <strong>Edit in the CMS.</strong> Content is read straight from PostgreSQL — projects,
            profile, skills, media and playlists.
          </li>
          <li>
            <strong>Save your changes.</strong> Every save revalidates the VI and EN pages plus the
            sitemap, so the public site is never stale.
          </li>
          <li>
            <strong>Verify on the live site.</strong> Open the portfolio and confirm; the Babylon
            scene keeps running fully client-side with JPL ephemeris positions.
          </li>
        </ol>
      </FormSection>
    </>
  );
}

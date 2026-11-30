import { count, eq } from "drizzle-orm";
import Link from "next/link";
import { contactMessages, mediaAssets, projects } from "@/db/schema";
import { AdminIcon, type AdminIconName } from "@/features/admin/icons";
import { AdminLinkButton, PageHeader } from "@/features/admin/ui";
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
    label: string;
    value: number;
    hint: string;
  }> = [
    {
      href: "/admin/projects",
      label: "Projects",
      value: projectCount?.value ?? 0,
      hint: `${draftCount?.value ?? 0} in draft`,
    },
    {
      href: "/admin/messages?status=new",
      label: "New messages",
      value: messageCount?.value ?? 0,
      hint: "unread in inbox",
    },
    {
      href: "/admin/media?status=ready",
      label: "Ready assets",
      value: mediaCount?.value ?? 0,
      hint: "verified for use",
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
      description: "Draft a bilingual case study and assign a cover plate and data mark.",
    },
    {
      href: "/admin/media",
      icon: "media",
      title: "Upload media",
      description:
        "Upload images (up to 12 MB) or audio (up to 35 MB) with automatic verification.",
    },
    {
      href: "/admin/messages?status=new",
      icon: "inbox",
      title: "Review the inbox",
      description: "Read incoming contact messages and update their status.",
    },
  ];

  return (
    <>
      <PageHeader
        title="Overview"
        actions={
          <AdminLinkButton href="/vi" icon="external" newTab>
            Open portfolio
          </AdminLinkButton>
        }
      />
      <section className="admin-metrics" aria-label="At a glance">
        {metrics.map((metric) => (
          <Link className="admin-metric" href={metric.href} key={metric.label}>
            <span className="admin-metric-label">{metric.label}</span>
            <strong>{metric.value}</strong>
            <small>{metric.hint}</small>
          </Link>
        ))}
      </section>
      <section className="admin-quick-list" aria-label="Quick actions">
        {quickActions.map((action) => (
          <Link className="admin-quick-row" href={action.href} key={action.href}>
            <AdminIcon name={action.icon} />
            <span>
              <strong>{action.title}</strong>
              <span>{action.description}</span>
            </span>
            <AdminIcon name="arrow" />
          </Link>
        ))}
      </section>
    </>
  );
}

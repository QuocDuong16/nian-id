import { count, eq } from "drizzle-orm";
import Link from "next/link";
import { contactMessages, mediaAssets, projects } from "@/db/schema";
import { AdminLinkButton, FormSection, PageHeader } from "@/features/admin/ui";
import { db } from "@/server/db/client";

export default async function AdminDashboard() {
  const [[projectCount], [messageCount], [mediaCount]] = await Promise.all([
    db.select({ value: count() }).from(projects),
    db.select({ value: count() }).from(contactMessages).where(eq(contactMessages.status, "new")),
    db.select({ value: count() }).from(mediaAssets).where(eq(mediaAssets.status, "ready")),
  ]);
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
        <Link className="admin-metric-card" href="/admin/projects">
          <span>Projects</span>
          <strong>{projectCount?.value ?? 0}</strong>
        </Link>
        <Link className="admin-metric-card" href="/admin/messages?status=new">
          <span>New messages</span>
          <strong>{messageCount?.value ?? 0}</strong>
        </Link>
        <Link className="admin-metric-card" href="/admin/media?status=ready">
          <span>Ready assets</span>
          <strong>{mediaCount?.value ?? 0}</strong>
        </Link>
      </section>
      <FormSection
        title="Publishing flow"
        description="A short reminder of how CMS changes reach the live portfolio."
      >
        <p>
          Nội dung public đọc trực tiếp từ PostgreSQL. Các thay đổi trong CMS sẽ revalidate cả bản
          VI, EN và sitemap; scene Babylon tiếp tục chạy hoàn toàn phía client.
        </p>
      </FormSection>
    </>
  );
}

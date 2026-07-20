import { count, eq } from "drizzle-orm";
import Link from "next/link";
import { contactMessages, mediaAssets, projects } from "@/db/schema";
import { db } from "@/server/db/client";

export default async function AdminDashboard() {
  const [[projectCount], [messageCount], [mediaCount]] = await Promise.all([
    db.select({ value: count() }).from(projects),
    db.select({ value: count() }).from(contactMessages).where(eq(contactMessages.status, "new")),
    db.select({ value: count() }).from(mediaAssets).where(eq(mediaAssets.status, "ready")),
  ]);
  return (
    <>
      <header className="admin-heading">
        <div>
          <p>CONTROL ROOM</p>
          <h1>Overview</h1>
        </div>
        <a href="/vi" target="_blank" rel="noreferrer">
          Open portfolio ↗
        </a>
      </header>
      <section className="admin-metrics">
        <Link href="/admin/projects">
          <span>Projects</span>
          <strong>{projectCount?.value ?? 0}</strong>
        </Link>
        <Link href="/admin/messages">
          <span>New messages</span>
          <strong>{messageCount?.value ?? 0}</strong>
        </Link>
        <Link href="/admin/media">
          <span>Ready assets</span>
          <strong>{mediaCount?.value ?? 0}</strong>
        </Link>
      </section>
      <section className="admin-card">
        <h2>Publishing flow</h2>
        <p>
          Nội dung public đọc trực tiếp từ PostgreSQL. Các thay đổi trong CMS sẽ revalidate cả bản
          VI, EN và sitemap; scene Babylon tiếp tục chạy hoàn toàn phía client.
        </p>
      </section>
    </>
  );
}

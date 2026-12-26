import { and, count, desc, eq, like, or } from "drizzle-orm";
import { contactMessages } from "@/db/schema";
import { queryChoice, queryPage, queryValue, type SearchParams } from "@/features/admin/filters";
import { ListFilters, Pagination } from "@/features/admin/list-filters";
import { MessageStatusForm } from "@/features/admin/message-status-form";
import {
  AdminLinkButton,
  CountLabel,
  EmptyState,
  PageHeader,
  StatusBadge,
} from "@/features/admin/ui";
import { db } from "@/server/db/client";
import { setMessageStatus } from "../actions";

const statuses = ["all", "new", "read", "replied", "archived", "spam"] as const;
const PAGE_SIZE = 25;

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const query = queryValue(params, "q");
  const status = queryChoice(params, "status", statuses, "all");
  const page = queryPage(params);
  const condition = and(
    status === "all" ? undefined : eq(contactMessages.status, status),
    query
      ? or(
          like(contactMessages.name, `%${query}%`),
          like(contactMessages.email, `%${query}%`),
          like(contactMessages.message, `%${query}%`),
        )
      : undefined,
  );
  const [messages, [filteredRow], [totalRow]] = await Promise.all([
    db
      .select()
      .from(contactMessages)
      .where(condition)
      .orderBy(desc(contactMessages.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ value: count() }).from(contactMessages).where(condition),
    db.select({ value: count() }).from(contactMessages),
  ]);
  const filtered = filteredRow?.value ?? 0;
  const total = totalRow?.value ?? 0;
  const pages = Math.max(1, Math.ceil(filtered / PAGE_SIZE));
  const hasFilters = Boolean(query || status !== "all");

  return (
    <>
      <PageHeader title="Contact messages" />
      <ListFilters
        searchPlaceholder="Search sender, email or message…"
        filters={[
          {
            name: "status",
            label: "Status",
            options: [
              { label: "All statuses", value: "all" },
              { label: "Unread", value: "new" },
              { label: "Read", value: "read" },
              { label: "Replied", value: "replied" },
              { label: "Archived", value: "archived" },
              { label: "Spam", value: "spam" },
            ],
          },
        ]}
      />
      <CountLabel
        filtered={filtered}
        total={total}
        noun={filtered === 1 ? "message" : "messages"}
      />
      <div className="admin-message-list">
        {messages.length ? (
          messages.map((message) => (
            <article
              className={`admin-message-card${message.status === "new" ? " is-unread" : ""}`}
              key={message.id}
            >
              <header>
                <div>
                  <h2>{message.name}</h2>
                  <a href={`mailto:${message.email}`}>{message.email}</a>
                </div>
                <StatusBadge status={message.status} />
              </header>
              <p className="admin-message-copy">{message.message}</p>
              <div className="admin-message-meta">
                <span>
                  {message.createdAt.toLocaleString("en-US", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
                <span>{message.locale.toUpperCase()}</span>
                <span>Spam score {message.spamScore}</span>
                <span>{message.sourcePath}</span>
                {message.consentAt ? (
                  <span>
                    Consent {message.consentAt.toLocaleDateString("en-US")} (
                    {message.consentVersion})
                  </span>
                ) : null}
              </div>
              <footer>
                <AdminLinkButton
                  href={`mailto:${message.email}?subject=${encodeURIComponent("Re: Portfolio enquiry")}`}
                  variant="ghost"
                  icon="arrow"
                >
                  Reply by email
                </AdminLinkButton>
                <MessageStatusForm
                  id={message.id}
                  status={message.status}
                  action={setMessageStatus}
                />
              </footer>
            </article>
          ))
        ) : (
          <section className="admin-card">
            <EmptyState
              icon="inbox"
              title={hasFilters ? "No messages match" : "Inbox is empty"}
              description={
                hasFilters
                  ? "Clear or adjust the search and status filters."
                  : "New portfolio enquiries will appear here."
              }
            />
          </section>
        )}
      </div>
      <Pagination page={page} pages={pages} />
    </>
  );
}

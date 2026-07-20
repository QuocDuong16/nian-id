import { desc } from "drizzle-orm";
import { contactMessages } from "@/db/schema";
import { db } from "@/server/db/client";
import { setMessageStatus } from "../actions";

export default async function MessagesPage() {
  const messages = await db
    .select()
    .from(contactMessages)
    .orderBy(desc(contactMessages.createdAt))
    .limit(250);
  return (
    <>
      <header className="admin-heading">
        <div>
          <p>INBOX</p>
          <h1>Contact messages</h1>
        </div>
        <span>{messages.length} latest</span>
      </header>
      <div className="admin-stack">
        {messages.map((message) => (
          <article className={`admin-card message-card message-${message.status}`} key={message.id}>
            <div className="admin-card-head">
              <div>
                <h2>{message.name}</h2>
                <a href={`mailto:${message.email}`}>{message.email}</a>
              </div>
              <span className={`status-pill status-${message.status}`}>{message.status}</span>
            </div>
            <p className="message-copy">{message.message}</p>
            <footer>
              <small>
                {message.createdAt.toLocaleString("vi-VN")} · {message.locale.toUpperCase()} · spam
                score {message.spamScore}
              </small>
              <form action={setMessageStatus}>
                <input type="hidden" name="id" value={message.id} />
                <select name="status" defaultValue={message.status}>
                  <option>new</option>
                  <option>read</option>
                  <option>replied</option>
                  <option>archived</option>
                  <option>spam</option>
                </select>
                <button className="admin-primary">Update</button>
              </form>
            </footer>
          </article>
        ))}
      </div>
    </>
  );
}

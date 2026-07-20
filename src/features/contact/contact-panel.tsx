"use client";

import { useState, type FormEvent } from "react";
import { Icon } from "@/components/icon";
import type { Locale } from "@/lib/locales";

type ContactPanelProps = {
  locale: Locale;
  formToken: string;
  projectId?: string;
  projectTitle?: string;
  onClose: () => void;
};

export function ContactPanel({
  locale,
  formToken,
  projectId,
  projectTitle,
  onClose,
}: ContactPanelProps) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [prefill, setPrefill] = useState(
    projectTitle
      ? locale === "vi"
        ? `Mình muốn biết thêm về ${projectTitle}.`
        : `I'd like to know more about ${projectTitle}.`
      : "",
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        locale,
        name: form.get("name"),
        email: form.get("email"),
        message: form.get("message"),
        website: form.get("website"),
        formToken,
        ...(projectId ? { projectId } : {}),
      }),
    });
    setStatus(response.ok ? "sent" : "error");
  }

  const copy =
    locale === "vi"
      ? {
          heading: "Trò chuyện với Nian",
          note: "Thường trả lời khi có một tách cà phê gần bên",
          intro: "Đây là một lời nhắn thật, không phải chatbot. Hãy kể mình nghe bạn đang nghĩ gì.",
          name: "Tên của bạn",
          email: "Email",
          message: "Lời nhắn",
          send: "Gửi lời nhắn",
          sending: "Đang gửi…",
          sent: "Đã nhận được rồi. Cảm ơn bạn đã ghé qua — mình sẽ phản hồi sớm.",
          error: "Chưa thể gửi lúc này. Vui lòng thử lại sau một chút.",
        }
      : {
          heading: "Chat with Nian",
          note: "Usually replies with coffee nearby",
          intro: "This is a real message, not a chatbot. Tell me what you are thinking about.",
          name: "Your name",
          email: "Email",
          message: "Message",
          send: "Send message",
          sending: "Sending…",
          sent: "Message received. Thanks for stopping by — I will get back to you soon.",
          error: "The message could not be sent just now. Please try again shortly.",
        };

  return (
    <section className="chat-panel glass" aria-label={copy.heading} role="dialog" aria-modal="true">
      <div className="chat-head">
        <div className="avatar small">NN</div>
        <div className="chat-person">
          <strong>{copy.heading}</strong>
          <span>
            <i className="status-dot" /> {copy.note}
          </span>
        </div>
        <button
          className="panel-close"
          onClick={onClose}
          aria-label={locale === "vi" ? "Đóng" : "Close"}
        >
          <Icon name="close" />
        </button>
      </div>
      {status === "sent" ? (
        <div className="contact-state success">{copy.sent}</div>
      ) : (
        <form className="contact-form" onSubmit={submit}>
          <p>{copy.intro}</p>
          <label>
            <span>{copy.name}</span>
            <input name="name" required minLength={2} maxLength={80} autoComplete="name" />
          </label>
          <label>
            <span>{copy.email}</span>
            <input name="email" type="email" required maxLength={254} autoComplete="email" />
          </label>
          <label>
            <span>{copy.message}</span>
            <textarea
              name="message"
              required
              minLength={10}
              maxLength={2000}
              value={prefill}
              onChange={(event) => setPrefill(event.target.value)}
            />
          </label>
          <label className="honeypot" aria-hidden="true">
            Website
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
          {status === "error" ? <p className="form-error">{copy.error}</p> : null}
          <button className="primary-btn contact-submit" disabled={status === "sending"}>
            {status === "sending" ? copy.sending : copy.send} <Icon name="send" />
          </button>
        </form>
      )}
    </section>
  );
}

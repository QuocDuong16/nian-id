"use client";

import { useRef, useState, type FormEvent } from "react";
import { Icon } from "@/components/icon";
import { useDialog } from "@/features/portfolio/use-dialog";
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
  const panelRef = useDialog(true, onClose);
  const inFlightRef = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setStatus("sending");
    const form = new FormData(event.currentTarget);
    try {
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
    } catch {
      setStatus("error");
    } finally {
      inFlightRef.current = false;
    }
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
          sent: "Đã nhận được lời nhắn. Cảm ơn bạn đã ghé qua — mình sẽ phản hồi sớm.",
          error: "Chưa thể gửi lúc này. Nội dung bạn viết vẫn còn nguyên; vui lòng thử lại.",
          close: "Đóng",
          cancel: "Để sau",
          privacy: "Chỉ dùng để trả lời bạn. Địa chỉ IP thô không được lưu.",
        }
      : {
          heading: "Talk to Nian",
          note: "Usually replies with coffee nearby",
          intro: "This is a real message, not a chatbot. Tell me what you are thinking about.",
          name: "Your name",
          email: "Email",
          message: "Message",
          send: "Send message",
          sending: "Sending…",
          sent: "Message received. Thanks for stopping by — I will get back to you soon.",
          error:
            "The message could not be sent just now. Your text is still here; please try again.",
          close: "Close",
          cancel: "Not now",
          privacy: "Used only to reply. Raw IP addresses are not stored.",
        };

  return (
    <div
      className="sheet-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="sheet contact-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-title"
        tabIndex={-1}
        ref={panelRef}
      >
        <header className="sheet-head">
          <div>
            <h2 id="contact-title">{copy.heading}</h2>
            <p className="sheet-sub">{copy.note}</p>
          </div>
          <button className="icon-btn sheet-close" onClick={onClose} aria-label={copy.close}>
            <Icon name="close" />
          </button>
        </header>
        {status === "sent" ? (
          <div className="contact-success" role="status">
            <p>{copy.sent}</p>
            <button className="btn-primary" onClick={onClose}>
              {copy.close}
            </button>
          </div>
        ) : (
          <form className="contact-form" onSubmit={submit} aria-busy={status === "sending"}>
            <p className="contact-intro">{copy.intro}</p>
            <label className="field">
              <span className="field-label">{copy.name}</span>
              <input name="name" required minLength={2} maxLength={80} autoComplete="name" />
            </label>
            <label className="field">
              <span className="field-label">{copy.email}</span>
              <input name="email" type="email" required maxLength={254} autoComplete="email" />
            </label>
            <label className="field">
              <span className="field-label">{copy.message}</span>
              <textarea
                name="message"
                required
                minLength={10}
                maxLength={2000}
                rows={5}
                value={prefill}
                onChange={(event) => setPrefill(event.target.value)}
              />
            </label>
            <label className="honeypot" aria-hidden="true">
              Website
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
            {status === "error" ? (
              <p className="form-error" role="alert">
                {copy.error}
              </p>
            ) : null}
            <div className="sheet-actions">
              <button className="btn-primary" disabled={status === "sending"}>
                {status === "sending" ? copy.sending : copy.send} <Icon name="send" />
              </button>
              <button type="button" className="btn-text" onClick={onClose}>
                {copy.cancel}
              </button>
            </div>
            <p className="contact-privacy">{copy.privacy}</p>
          </form>
        )}
      </section>
    </div>
  );
}

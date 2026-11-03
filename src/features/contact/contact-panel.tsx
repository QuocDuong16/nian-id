"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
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

function newIdempotencyKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = Array.from(crypto.getRandomValues(new Uint8Array(16)));
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = bytes.map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function submissionFingerprint(values: {
  name: string;
  email: string;
  message: string;
  projectId?: string;
}) {
  return [values.name, values.email, values.message, values.projectId ?? ""].join("\u0000");
}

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
  const successRef = useRef<HTMLDivElement>(null);
  const inFlightRef = useRef(false);
  const submissionRef = useRef<{ key: string; fingerprint: string } | null>(null);

  useEffect(() => {
    if (status === "sent") successRef.current?.focus();
  }, [status]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setStatus("sending");
    const form = new FormData(event.currentTarget);
    const name = form.get("name")?.toString() ?? "";
    const email = form.get("email")?.toString() ?? "";
    const message = form.get("message")?.toString() ?? "";
    const fingerprint = submissionFingerprint({
      name,
      email,
      message,
      ...(projectId ? { projectId } : {}),
    });
    if (!submissionRef.current || submissionRef.current.fingerprint !== fingerprint) {
      submissionRef.current = { key: newIdempotencyKey(), fingerprint };
    }
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          name,
          email,
          message,
          website: form.get("website"),
          formToken,
          idempotencyKey: submissionRef.current.key,
          ...(projectId ? { projectId } : {}),
        }),
      });
      if (response.ok) {
        submissionRef.current = null;
        setStatus("sent");
      } else {
        setStatus("error");
      }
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
        <div className="sheet-head">
          <div>
            <h2 id="contact-title">{copy.heading}</h2>
            <p className="sheet-sub">{copy.note}</p>
          </div>
          <button className="icon-btn sheet-close" onClick={onClose} aria-label={copy.close}>
            <Icon name="close" />
          </button>
        </div>
        {status === "sent" ? (
          <div className="contact-success" role="status" tabIndex={-1} ref={successRef}>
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

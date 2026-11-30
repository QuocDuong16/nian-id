"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Icon } from "@/components/icon";
import { useDialog } from "@/features/portfolio/use-dialog";
import type { Locale } from "@/lib/locales";

type ContactPanelProps = {
  locale: Locale;
  formToken: string;
  profileEmail?: string;
  projectId?: string;
  projectTitle?: string;
  onClose: () => void;
};

type FieldErrors = { name?: string; email?: string; message?: string };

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

// Mirrors the server schema: trim, then length; format check for email.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactPanel({
  locale,
  formToken,
  profileEmail = "hello@nian.id",
  projectId,
  projectTitle,
  onClose,
}: ContactPanelProps) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorKind, setErrorKind] = useState<"rate_limited" | "server" | "client" | null>(null);
  const [prefill, setPrefill] = useState(
    projectTitle
      ? locale === "vi"
        ? `Mình muốn biết thêm về ${projectTitle}.`
        : `I'd like to know more about ${projectTitle}.`
      : "",
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const attemptedRef = useRef(false);
  const panelRef = useDialog(true, onClose);
  const successRef = useRef<HTMLDivElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const inFlightRef = useRef(false);
  const submissionRef = useRef<{ key: string; fingerprint: string } | null>(null);

  useEffect(() => {
    if (status === "sent") successRef.current?.focus();
    // A failed send must not leave focus on body: the submit button blurs
    // itself while disabled, so the retry action takes focus back.
    if (status === "error") retryRef.current?.focus();
  }, [status]);

  const copy =
    locale === "vi"
      ? {
          heading: "Trò chuyện với Nian",
          note: "Phản hồi qua email trong 1–2 ngày làm việc",
          intro:
            "Tin nhắn được gửi trực tiếp tới hộp thư của mình, không phải chatbot. Hãy viết ngắn gọn về dự án hoặc câu hỏi của bạn.",
          name: "Tên của bạn",
          email: "Email",
          message: "Lời nhắn",
          send: "Gửi lời nhắn",
          sending: "Đang gửi…",
          sentTitle: "Đã nhận được lời nhắn.",
          sent: "Cảm ơn bạn đã ghé qua — mình sẽ phản hồi sớm.",
          errorRateLimited:
            "Bạn đã gửi quá nhiều lần trong thời gian ngắn. Vui lòng đợi ít phút rồi thử lại, hoặc gửi email trực tiếp bên dưới — nội dung bạn viết vẫn còn nguyên.",
          errorServer:
            "Không thể gửi lời nhắn lúc này do lỗi kết nối hoặc máy chủ. Hãy thử gửi lại hoặc liên hệ qua email bên dưới — nội dung bạn viết vẫn còn nguyên.",
          errorClient:
            "Phiên biểu mẫu không hợp lệ hoặc đã hết hạn. Hãy tải lại trang rồi thử gửi lại, hoặc gửi email trực tiếp bên dưới.",
          retry: "Gửi lại",
          close: "Đóng",
          sendAnother: "Gửi ghi chú khác",
          browseProjects: "Xem lại các dự án",
          cancel: "Hủy",
          directPrefix: "Hoặc gửi trực tiếp tới ",
          privacy: "Thông tin chỉ dùng để phản hồi lời nhắn này.",
          nameRequired: "Cho mình biết tên của bạn.",
          nameShort: "Tên cần ít nhất 2 ký tự.",
          emailRequired: "Cần một địa chỉ email để mình có thể trả lời.",
          emailFormat: "Địa chỉ email chưa đúng — ví dụ: ban@example.com.",
          messageRequired: "Hãy viết vài dòng về điều bạn muốn trao đổi.",
          messageShort: "Lời nhắn cần ít nhất 10 ký tự.",
        }
      : {
          heading: "Talk to Nian",
          note: "Usually replies by email within 1–2 business days",
          intro:
            "Messages go straight to my inbox — this is a real person, not a chatbot. Share a few details about your project or question.",
          name: "Your name",
          email: "Email",
          message: "Message",
          send: "Send message",
          sending: "Sending…",
          sentTitle: "Message received.",
          sent: "Thanks for stopping by — I will get back to you soon.",
          errorRateLimited:
            "Too many messages sent in a short window. Wait a few minutes before trying again, or email directly below — your message is preserved.",
          errorServer:
            "Couldn't send your message due to a connection or server issue. Try again or write directly to the email below — your text is still here.",
          errorClient:
            "This form session could not be verified. Reload the page and try again, or write directly to the email below.",
          retry: "Try again",
          close: "Close",
          sendAnother: "Write another note",
          browseProjects: "Browse the projects",
          cancel: "Cancel",
          directPrefix: "Or write directly to ",
          privacy: "Your details are used only to reply to this message.",
          nameRequired: "Please add your name.",
          nameShort: "Your name needs at least 2 characters.",
          emailRequired: "An email address is needed so I can reply.",
          emailFormat: "That email address doesn't look right — e.g. you@example.com.",
          messageRequired: "Write a few lines about what you would like to discuss.",
          messageShort: "The message needs at least 10 characters.",
        };

  function validateField(field: "name" | "email" | "message", value: string): string | undefined {
    const trimmed = value.trim();
    if (field === "name") {
      if (!trimmed) return copy.nameRequired;
      if (trimmed.length < 2) return copy.nameShort;
      return undefined;
    }
    if (field === "email") {
      if (!trimmed) return copy.emailRequired;
      if (trimmed.length > 254 || !EMAIL_PATTERN.test(trimmed)) return copy.emailFormat;
      return undefined;
    }
    if (!trimmed) return copy.messageRequired;
    if (trimmed.length < 10) return copy.messageShort;
    return undefined;
  }

  function revalidateField(field: keyof FieldErrors, value: string) {
    if (!attemptedRef.current) return;
    setErrors((current) => ({ ...current, [field]: validateField(field, value) }));
  }

  function onNameChange(event: ChangeEvent<HTMLInputElement>) {
    setName(event.target.value);
    revalidateField("name", event.target.value);
  }

  function onEmailChange(event: ChangeEvent<HTMLInputElement>) {
    setEmail(event.target.value);
    revalidateField("email", event.target.value);
  }

  function onMessageChange(event: ChangeEvent<HTMLTextAreaElement>) {
    setPrefill(event.target.value);
    revalidateField("message", event.target.value);
  }

  function handleSendAnother() {
    attemptedRef.current = false;
    setErrors({});
    setName("");
    setEmail("");
    setPrefill("");
    setErrorKind(null);
    setStatus("idle");
    window.setTimeout(() => nameRef.current?.focus(), 0);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlightRef.current) return;
    const nextErrors: FieldErrors = {};
    const nameError = validateField("name", name);
    const emailError = validateField("email", email);
    const messageError = validateField("message", prefill);
    if (nameError) nextErrors.name = nameError;
    if (emailError) nextErrors.email = emailError;
    if (messageError) nextErrors.message = messageError;
    if (nameError || emailError || messageError) {
      attemptedRef.current = true;
      setErrors(nextErrors);
      const firstInvalid = nameError
        ? nameRef.current
        : emailError
          ? emailRef.current
          : messageRef.current;
      firstInvalid?.focus();
      return;
    }
    attemptedRef.current = true;
    setErrors({});
    setErrorKind(null);
    inFlightRef.current = true;
    setStatus("sending");
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = prefill.trim();
    const fingerprint = submissionFingerprint({
      name: trimmedName,
      email: trimmedEmail,
      message: trimmedMessage,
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
          name: trimmedName,
          email: trimmedEmail,
          message: trimmedMessage,
          website: new FormData(event.currentTarget).get("website"),
          formToken,
          idempotencyKey: submissionRef.current.key,
          ...(projectId ? { projectId } : {}),
        }),
      });
      if (response.ok) {
        submissionRef.current = null;
        setErrorKind(null);
        setStatus("sent");
      } else if (response.status === 429) {
        setErrorKind("rate_limited");
        setStatus("error");
      } else if (response.status >= 400 && response.status < 500) {
        setErrorKind("client");
        setStatus("error");
      } else {
        setErrorKind("server");
        setStatus("error");
      }
    } catch {
      setErrorKind("server");
      setStatus("error");
    } finally {
      inFlightRef.current = false;
    }
  }

  const fieldError = (field: keyof FieldErrors, id: string) =>
    errors[field] ? (
      <p className="field-error" id={id}>
        {errors[field]}
      </p>
    ) : null;

  return (
    <div
      className="sheet-backdrop is-drawer"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="sheet-panel contact-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-title"
        tabIndex={-1}
        ref={panelRef}
      >
        <div className="sheet-head">
          <div>
            <h2 className="sheet-title" id="contact-title">
              {copy.heading}
            </h2>
            <p className="sheet-subtitle">{copy.note}</p>
          </div>
          <button type="button" className="icon-close" onClick={onClose} aria-label={copy.close}>
            <Icon name="close" />
          </button>
        </div>
        {status === "sent" ? (
          <div className="contact-success" role="status" tabIndex={-1} ref={successRef}>
            <strong className="contact-success-title">{copy.sentTitle}</strong>
            <p className="contact-success-desc">{copy.sent}</p>
            <div className="contact-success-actions">
              <button type="button" className="btn-primary" onClick={onClose}>
                {copy.close}
              </button>
              <button type="button" className="btn-text" onClick={handleSendAnother}>
                {copy.sendAnother}
              </button>
              <Link className="btn-text" href={`/${locale}#projects`} onClick={onClose}>
                {copy.browseProjects}
              </Link>
            </div>
          </div>
        ) : (
          <form
            className="contact-form"
            onSubmit={submit}
            noValidate
            aria-busy={status === "sending"}
          >
            <p className="contact-intro">{copy.intro}</p>
            <label className="field" htmlFor="contact-name">
              <span className="field-label">{copy.name}</span>
              <input
                id="contact-name"
                name="name"
                ref={nameRef}
                value={name}
                onChange={onNameChange}
                required
                minLength={2}
                maxLength={80}
                autoComplete="name"
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? "contact-name-error" : undefined}
              />
              {fieldError("name", "contact-name-error")}
            </label>
            <label className="field" htmlFor="contact-email">
              <span className="field-label">{copy.email}</span>
              <input
                id="contact-email"
                name="email"
                type="email"
                ref={emailRef}
                value={email}
                onChange={onEmailChange}
                required
                maxLength={254}
                autoComplete="email"
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={errors.email ? "contact-email-error" : undefined}
              />
              {fieldError("email", "contact-email-error")}
            </label>
            <label className="field" htmlFor="contact-message">
              <span className="field-label">{copy.message}</span>
              <textarea
                id="contact-message"
                name="message"
                ref={messageRef}
                required
                minLength={10}
                maxLength={2000}
                rows={5}
                value={prefill}
                onChange={onMessageChange}
                aria-invalid={errors.message ? true : undefined}
                aria-describedby={errors.message ? "contact-message-error" : undefined}
              />
              {fieldError("message", "contact-message-error")}
            </label>
            <label className="honeypot" aria-hidden="true">
              Website
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
            {status === "error" ? (
              <p className="form-error" role="alert">
                {errorKind === "rate_limited"
                  ? copy.errorRateLimited
                  : errorKind === "client"
                    ? copy.errorClient
                    : copy.errorServer}
              </p>
            ) : null}
            <div className="sheet-actions">
              <button
                type="submit"
                className="btn-primary"
                ref={retryRef}
                disabled={status === "sending"}
              >
                {status === "sending" ? copy.sending : status === "error" ? copy.retry : copy.send}{" "}
                <Icon name="send" />
              </button>
              <button type="button" className="btn-text" onClick={onClose}>
                {copy.cancel}
              </button>
            </div>
            <p className="contact-direct-note">
              {copy.directPrefix}
              <strong>{profileEmail}</strong>
            </p>
            <p className="contact-privacy">{copy.privacy}</p>
          </form>
        )}
      </section>
    </div>
  );
}

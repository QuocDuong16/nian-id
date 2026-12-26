"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Icon } from "@/components/icon";
import { useDialog } from "@/features/portfolio/use-dialog";
import type { Locale } from "@/lib/locales";

type ContactPanelProps = {
  locale: Locale;
  turnstileSiteKey?: string | undefined;
  profileEmail?: string;
  projectId?: string;
  projectTitle?: string;
  onClose: () => void;
};

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
    },
  ) => string;
  remove: (widgetId?: string) => void;
  reset: (widgetId?: string) => void;
};

function turnstileApi(): TurnstileApi | undefined {
  return (window as unknown as { turnstile?: TurnstileApi }).turnstile;
}

type FieldErrors = {
  name?: string | undefined;
  email?: string | undefined;
  message?: string | undefined;
  consent?: string | undefined;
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

// Mirrors the server schema: trim, then length; format check for email.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactPanel({
  locale,
  turnstileSiteKey,
  profileEmail = "contact@niand.id.vn",
  projectId,
  projectTitle,
  onClose,
}: ContactPanelProps) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [formToken, setFormToken] = useState("");
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const turnstileRef = useRef<HTMLDivElement>(null);
  const turnstileWidgetRef = useRef<string | null>(null);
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
  const consentRef = useRef<HTMLInputElement>(null);
  const inFlightRef = useRef(false);
  const submissionRef = useRef<{ key: string; fingerprint: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/contact/token", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("token_request_failed");
        const data = (await response.json()) as { token?: string };
        if (!data.token) throw new Error("token_missing");
        if (!cancelled) setFormToken(data.token);
      })
      .catch(() => {
        // A fresh token is requested again on submit if this prefetch fails.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (status === "sent") successRef.current?.focus();
    // A failed send must not leave focus on body: the submit button blurs
    // itself while disabled, so the retry action takes focus back.
    if (status === "error") retryRef.current?.focus();
  }, [status]);

  useEffect(() => {
    if (!turnstileSiteKey) return;
    let cancelled = false;
    const render = () => {
      const api = turnstileApi();
      if (cancelled || !api || !turnstileRef.current || turnstileWidgetRef.current) return;
      turnstileWidgetRef.current = api.render(turnstileRef.current, {
        sitekey: turnstileSiteKey,
        callback: (token) => setTurnstileToken(token),
        "expired-callback": () => setTurnstileToken(""),
        "error-callback": () => setTurnstileToken(""),
      });
    };
    const scriptSelector = 'script[data-nian-turnstile="true"]';
    if (turnstileApi()) {
      render();
    } else {
      const existing = document.querySelector<HTMLScriptElement>(scriptSelector);
      if (existing) {
        existing.addEventListener("load", render);
      } else {
        const script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.dataset.nianTurnstile = "true";
        script.addEventListener("load", render);
        document.head.appendChild(script);
      }
    }
    return () => {
      cancelled = true;
      const api = turnstileApi();
      if (api && turnstileWidgetRef.current) api.remove(turnstileWidgetRef.current);
      turnstileWidgetRef.current = null;
    };
  }, [turnstileSiteKey]);

  const copy =
    locale === "vi"
      ? {
          heading: "Trò chuyện với Nian",
          note: "Phản hồi qua email trong 1–2 ngày làm việc",
          intro:
            "Gửi trực tiếp tới hộp thư của mình — không phải chatbot. Vài dòng về dự án hoặc câu hỏi là đủ.",
          name: "Tên của bạn",
          namePlaceholder: "Tên bạn muốn mình gọi",
          email: "Email",
          emailPlaceholder: "ban@example.com",
          message: "Lời nhắn",
          messagePlaceholder: "Mình muốn trao đổi về…",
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
          privacy: "Thông tin chỉ dùng để phản hồi lời nhắn này; không dùng cho quảng cáo.",
          consentLabel: "Tôi đã đọc và đồng ý xử lý dữ liệu cá nhân theo",
          consentLink: "Chính sách quyền riêng tư",
          consentAria: "Tôi đã đọc và đồng ý xử lý dữ liệu cá nhân theo Chính sách quyền riêng tư",
          consentRequired: "Vui lòng đọc và đồng ý với Chính sách quyền riêng tư trước khi gửi.",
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
            "Goes straight to my inbox — a real person, not a chatbot. A few lines about your project or question are enough.",
          name: "Your name",
          namePlaceholder: "How should I address you?",
          email: "Email",
          emailPlaceholder: "you@example.com",
          message: "Message",
          messagePlaceholder: "I'd like to talk about…",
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
          privacy: "Your details are used only to reply to this message; never for advertising.",
          consentLabel: "I have read and agree to personal data processing under the",
          consentLink: "Privacy Policy",
          consentAria: "I have read and agree to personal data processing under the Privacy Policy",
          consentRequired: "Please read and agree to the Privacy Policy before sending.",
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

  function revalidateField(field: "name" | "email" | "message", value: string) {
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
    setPrivacyConsent(false);
    setErrorKind(null);
    setStatus("idle");
    window.setTimeout(() => nameRef.current?.focus(), 0);
  }

  async function ensureFormToken() {
    if (formToken) return formToken;
    const response = await fetch("/api/contact/token", { cache: "no-store" });
    if (!response.ok) throw new Error("token_request_failed");
    const data = (await response.json()) as { token?: string };
    if (!data.token) throw new Error("token_missing");
    setFormToken(data.token);
    return data.token;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (inFlightRef.current) return;
    const nextErrors: FieldErrors = {};
    const nameError = validateField("name", name);
    const emailError = validateField("email", email);
    const messageError = validateField("message", prefill);
    const consentError = privacyConsent ? undefined : copy.consentRequired;
    if (nameError) nextErrors.name = nameError;
    if (emailError) nextErrors.email = emailError;
    if (messageError) nextErrors.message = messageError;
    if (consentError) nextErrors.consent = consentError;
    if (nameError || emailError || messageError || consentError) {
      attemptedRef.current = true;
      setErrors(nextErrors);
      const firstInvalid = nameError
        ? nameRef.current
        : emailError
          ? emailRef.current
          : messageError
            ? messageRef.current
            : consentRef.current;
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
      const token = await ensureFormToken();
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          name: trimmedName,
          email: trimmedEmail,
          message: trimmedMessage,
          website: new FormData(form).get("website"),
          formToken: token,
          privacyConsent: true,
          idempotencyKey: submissionRef.current.key,
          ...(turnstileToken ? { turnstileToken } : {}),
          ...(projectId ? { projectId } : {}),
        }),
      });
      if (response.ok) {
        submissionRef.current = null;
        setErrorKind(null);
        setStatus("sent");
      } else {
        if (turnstileToken) {
          setTurnstileToken("");
          if (turnstileWidgetRef.current) turnstileApi()?.reset(turnstileWidgetRef.current);
        }
        if (response.status === 429) {
          setErrorKind("rate_limited");
          setStatus("error");
        } else if (response.status >= 400 && response.status < 500) {
          if (response.status === 400) setFormToken("");
          setErrorKind("client");
          setStatus("error");
        } else {
          setErrorKind("server");
          setStatus("error");
        }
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
            <div className="contact-row">
              <label className="field" htmlFor="contact-name">
                <span className="field-label">{copy.name}</span>
                <input
                  id="contact-name"
                  name="name"
                  ref={nameRef}
                  value={name}
                  onChange={onNameChange}
                  placeholder={copy.namePlaceholder}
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
                  placeholder={copy.emailPlaceholder}
                  required
                  maxLength={254}
                  autoComplete="email"
                  aria-invalid={errors.email ? true : undefined}
                  aria-describedby={errors.email ? "contact-email-error" : undefined}
                />
                {fieldError("email", "contact-email-error")}
              </label>
            </div>
            <label className="field" htmlFor="contact-message">
              <span className="field-label">{copy.message}</span>
              <textarea
                id="contact-message"
                name="message"
                ref={messageRef}
                placeholder={copy.messagePlaceholder}
                required
                minLength={10}
                maxLength={2000}
                rows={4}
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
            <div className="contact-consent">
              <input
                id="contact-privacy-consent"
                name="privacyConsent"
                type="checkbox"
                ref={consentRef}
                checked={privacyConsent}
                onChange={(event) => {
                  setPrivacyConsent(event.target.checked);
                  if (event.target.checked) {
                    setErrors((current) => ({ ...current, consent: undefined }));
                  }
                }}
                required
                aria-label={copy.consentAria}
                aria-invalid={errors.consent ? true : undefined}
                aria-describedby={errors.consent ? "contact-consent-error" : undefined}
              />
              <span className="contact-consent-text">
                <label htmlFor="contact-privacy-consent">{copy.consentLabel}</label>{" "}
                <Link
                  href={`/${locale}/privacy`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(event) => event.stopPropagation()}
                >
                  {copy.consentLink}
                </Link>
                .
              </span>
            </div>
            {errors.consent ? (
              <p className="field-error" id="contact-consent-error">
                {errors.consent}
              </p>
            ) : null}
            {turnstileSiteKey ? (
              <div className="contact-turnstile" ref={turnstileRef} aria-hidden="true" />
            ) : null}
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
            <div className="contact-foot">
              <p className="contact-direct-note">
                {copy.directPrefix}
                <a href={`mailto:${profileEmail}`}>{profileEmail}</a>
              </p>
              <p className="contact-privacy">{copy.privacy}</p>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

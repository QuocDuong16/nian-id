"use client";

import Link from "next/link";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Icon } from "@/components/icon";
import type { PublicAbout, PublicProfile, PublicSocialLink } from "@/features/portfolio/types";
import { useDialog } from "@/features/portfolio/use-dialog";
import type { Locale } from "@/lib/locales";

export function AboutModal({
  locale,
  about,
  profile,
  socialLinks,
  capabilities,
  onClose,
  onOpenContact,
}: {
  locale: Locale;
  about: PublicAbout;
  profile: PublicProfile;
  socialLinks: PublicSocialLink[];
  capabilities: string[];
  onClose: () => void;
  onOpenContact?: () => void;
}) {
  const panelRef = useDialog(true, onClose);
  const [copied, setCopied] = useState(false);
  const copy =
    locale === "vi"
      ? {
          close: "Đóng",
          links: "Liên kết",
          cta: "Bắt đầu trò chuyện →",
          openMail: "Mở ứng dụng mail",
          copyEmail: "Sao chép email",
          copied: "Đã sao chép",
          privacy: "Chính sách quyền riêng tư",
        }
      : {
          close: "Close",
          links: "Links",
          cta: "Start a conversation →",
          openMail: "Open mail app",
          copyEmail: "Copy email",
          copied: "Copied",
          privacy: "Privacy Policy",
        };

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  }

  return (
    <div
      className="sheet-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="sheet-panel about-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-heading"
        tabIndex={-1}
        ref={panelRef}
      >
        <div className="sheet-head">
          <div>
            <h2 className="sheet-title" id="about-heading">
              {about.heading}
            </h2>
            <p className="sheet-subtitle">{about.eyebrow}</p>
          </div>
          <button type="button" className="icon-close" onClick={onClose} aria-label={copy.close}>
            <Icon name="close" />
          </button>
        </div>

        <p className="about-lead">{about.lead}</p>
        <div className="about-body prose">
          <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>
            {about.bodyMarkdown}
          </ReactMarkdown>
        </div>

        <blockquote className="about-quote">{about.quote}</blockquote>

        <dl className="about-stats" aria-label={about.heading}>
          {about.stats.map((stat) => (
            <div key={stat.label}>
              <dt>{stat.label}</dt>
              <dd>{stat.value}</dd>
            </div>
          ))}
        </dl>

        {capabilities.length > 0 ? (
          <div className="chip-row">
            {capabilities.map((cap) => (
              <span className="cap-chip" key={cap}>
                {cap}
              </span>
            ))}
          </div>
        ) : null}

        <div className="about-social" aria-label={copy.links}>
          <ul className="about-social-row">
            {socialLinks.map((social) => (
              <li key={social.id}>
                <a
                  className="social-link"
                  href={social.url}
                  target={social.url.startsWith("http") ? "_blank" : undefined}
                  rel={social.url.startsWith("http") ? "noopener noreferrer" : undefined}
                >
                  {social.label} <Icon name="arrow" />
                </a>
              </li>
            ))}
          </ul>
          <div className="about-contact-row">
            <a className="social-link" href={`mailto:${profile.email}`}>
              {copy.openMail} <Icon name="arrow" />
            </a>
            <button type="button" className="social-link" onClick={handleCopyEmail}>
              {copied ? copy.copied : copy.copyEmail}
            </button>
          </div>
          <p className="about-meta">
            <a href={`mailto:${profile.email}`}>{profile.email}</a> · {profile.location} ·{" "}
            {profile.timezone} ·{" "}
            <Link className="about-privacy-link" href={`/${locale}/privacy`}>
              {copy.privacy}
            </Link>
          </p>
        </div>

        {onOpenContact ? (
          <div className="about-actions">
            <button type="button" className="btn-primary" onClick={onOpenContact}>
              {copy.cta}
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}

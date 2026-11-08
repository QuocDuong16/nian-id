"use client";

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
  onClose,
}: {
  locale: Locale;
  about: PublicAbout;
  profile: PublicProfile;
  socialLinks: PublicSocialLink[];
  onClose: () => void;
}) {
  const panelRef = useDialog(true, onClose);
  const copy =
    locale === "vi"
      ? {
          close: "Đóng",
          controls: "Phím tắt",
          home: "Góc nhìn chính",
          galaxy: "Thiên hà",
          orbit: "Quỹ đạo",
          labels: "Nhãn",
          orbitLines: "Đường quỹ đạo",
          rotation: "Tốc độ tự quay",
          timeline: "Máy thời gian",
          links: "Liên kết",
        }
      : {
          close: "Close",
          controls: "Keyboard",
          home: "Home view",
          galaxy: "Galaxy",
          orbit: "Orbit view",
          labels: "Labels",
          orbitLines: "Orbit lines",
          rotation: "Rotation speed",
          timeline: "Time machine",
          links: "Links",
        };

  return (
    <div
      className="sheet-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="sheet about-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-heading"
        tabIndex={-1}
        ref={panelRef}
      >
        <div className="sheet-head">
          <div>
            <h2 id="about-heading">{about.heading}</h2>
            <p className="sheet-sub">{about.eyebrow}</p>
          </div>
          <button className="icon-btn sheet-close" onClick={onClose} aria-label={copy.close}>
            <Icon name="close" />
          </button>
        </div>
        <div className="about-layout">
          <div className="about-main">
            <p className="about-lead">{about.lead}</p>
            <div className="prose">
              <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>
                {about.bodyMarkdown}
              </ReactMarkdown>
            </div>
            <dl className="about-stats" aria-label={about.heading}>
              {about.stats.map((stat) => (
                <div key={stat.label}>
                  <dt>{stat.label}</dt>
                  <dd>{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <aside className="about-side">
            <blockquote className="about-quote">{about.quote}</blockquote>
            <div className="about-social" aria-label={copy.links}>
              <h3>{copy.links}</h3>
              <ul className="social-row">
                {socialLinks.map((social) => (
                  <li key={social.id}>
                    <a
                      className="social-link"
                      href={social.url}
                      target={social.url.startsWith("http") ? "_blank" : undefined}
                      rel="noreferrer"
                    >
                      {social.label} <Icon name="arrow" />
                    </a>
                  </li>
                ))}
                <li>
                  <a className="social-link" href={`mailto:${profile.email}`}>
                    {profile.email}
                  </a>
                </li>
              </ul>
              <p className="about-meta">
                {profile.location} · {profile.timezone}
              </p>
            </div>
            <div className="about-keys">
              <h3>{copy.controls}</h3>
              <dl className="keygrid">
                <div>
                  <dt>{copy.home}</dt>
                  <dd>
                    <kbd>H</kbd>
                  </dd>
                </div>
                <div>
                  <dt>{copy.orbit}</dt>
                  <dd>
                    <kbd>S</kbd>
                  </dd>
                </div>
                <div>
                  <dt>{copy.galaxy}</dt>
                  <dd>
                    <kbd>G</kbd>
                  </dd>
                </div>
                <div>
                  <dt>{copy.orbitLines}</dt>
                  <dd>
                    <kbd>O</kbd>
                  </dd>
                </div>
                <div>
                  <dt>{copy.labels}</dt>
                  <dd>
                    <kbd>L</kbd>
                  </dd>
                </div>
                <div>
                  <dt>{copy.rotation}</dt>
                  <dd>
                    <kbd>R</kbd>
                  </dd>
                </div>
                <div>
                  <dt>{copy.timeline}</dt>
                  <dd>
                    <kbd>T</kbd>
                  </dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}

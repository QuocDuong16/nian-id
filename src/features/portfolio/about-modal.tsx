"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Icon } from "@/components/icon";
import type { PublicAbout } from "@/features/portfolio/types";
import type { Locale } from "@/lib/locales";

export function AboutModal({
  locale,
  about,
  onClose,
}: {
  locale: Locale;
  about: PublicAbout;
  onClose: () => void;
}) {
  const copy =
    locale === "vi"
      ? {
          close: "Đóng",
          controls: "Điều khiển không gian",
          home: "Góc nhìn chính",
          galaxy: "Thiên hà",
          orbit: "Quỹ đạo",
          labels: "Nhãn",
          timeline: "Máy thời gian",
        }
      : {
          close: "Close",
          controls: "Scene controls",
          home: "Home view",
          galaxy: "Galaxy",
          orbit: "Orbit",
          labels: "Labels",
          timeline: "Time machine",
        };
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="about-modal glass"
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-heading"
      >
        <div className="modal-head">
          <div>
            <p className="eyebrow">{about.eyebrow}</p>
            <h2 id="about-heading">{about.heading}</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label={copy.close}>
            <Icon name="close" />
          </button>
        </div>
        <div className="about-grid">
          <div>
            <p className="about-lead">{about.lead}</p>
            <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>
              {about.bodyMarkdown}
            </ReactMarkdown>
            <div className="about-stat-grid">
              {about.stats.map((stat) => (
                <div className="about-stat" key={stat.label}>
                  <b>{stat.value}</b>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3>{copy.controls}</h3>
            <div className="keygrid">
              <div className="keyrow">
                <span>{copy.home}</span>
                <kbd>H</kbd>
              </div>
              <div className="keyrow">
                <span>{copy.galaxy}</span>
                <kbd>G</kbd>
              </div>
              <div className="keyrow">
                <span>{copy.orbit}</span>
                <kbd>S</kbd>
              </div>
              <div className="keyrow">
                <span>{copy.labels}</span>
                <kbd>L</kbd>
              </div>
              <div className="keyrow">
                <span>{copy.timeline}</span>
                <kbd>T</kbd>
              </div>
            </div>
            <div className="about-quote">“{about.quote}”</div>
          </div>
        </div>
      </section>
    </div>
  );
}

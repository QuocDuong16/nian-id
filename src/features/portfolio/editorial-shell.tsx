"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Icon } from "@/components/icon";
import { AudioController } from "@/features/portfolio/audio-controller";
import type { PortfolioExperiencePayload } from "@/features/portfolio/types";
import { rememberManualLocale } from "@/lib/detect-locale";
import type { Locale } from "@/lib/locales";

const AboutModal = dynamic(() => import("./about-modal").then((module) => module.AboutModal), {
  ssr: false,
});
const ContactPanel = dynamic(
  () => import("@/features/contact/contact-panel").then((module) => module.ContactPanel),
  { ssr: false },
);

type ContactTarget = { id: string; title: string };

type EditorialShellContextValue = {
  openAbout: () => void;
  openContact: (project?: ContactTarget) => void;
};

const EditorialShellContext = createContext<EditorialShellContextValue | null>(null);

export function useEditorialShell(): EditorialShellContextValue {
  const ctx = useContext(EditorialShellContext);
  if (!ctx) {
    throw new Error("useEditorialShell must be used inside EditorialShell");
  }
  return ctx;
}

function formatTime(seconds: number) {
  const value = Math.max(0, Math.floor(seconds));
  const m = String(Math.floor(value / 60)).padStart(2, "0");
  const s = String(value % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function buildLocaleHref(pathname: string, currentLocale: Locale, targetLocale: Locale): string {
  if (!pathname) return `/${targetLocale}`;
  const prefix = `/${currentLocale}`;
  if (pathname === prefix) return `/${targetLocale}`;
  if (pathname.startsWith(`${prefix}/`)) {
    return `/${targetLocale}${pathname.slice(prefix.length)}`;
  }
  return `/${targetLocale}`;
}

export function EditorialShell({
  payload,
  turnstileSiteKey,
  children,
}: {
  payload: PortfolioExperiencePayload;
  turnstileSiteKey?: string | undefined;
  children: ReactNode;
}) {
  const { locale, profile, about, capabilities, tracks, socialLinks } = payload;
  const pathname = usePathname();
  const isIndex = pathname === `/${locale}` || pathname === "/";

  const [aboutOpen, setAboutOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactProject, setContactProject] = useState<ContactTarget | undefined>(undefined);

  const [audioOpen, setAudioOpen] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [musicElapsed, setMusicElapsed] = useState(0);
  const [volume, setVolume] = useState(0.35);
  const [toast, setToast] = useState("");

  const audioRef = useRef<AudioController | null>(null);
  const audioControlsRef = useRef<HTMLDivElement>(null);
  const audioToggleBtnRef = useRef<HTMLButtonElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const currentTrack = tracks[trackIndex];

  const copy =
    locale === "vi"
      ? {
          colophon: "№ 04 · BẢN GIẤY 2026",
          navLabel: "Điều hướng chính",
          homeAria: "Nian — Về mục lục",
          navIndex: "Mục lục",
          navAbout: "Hồ sơ",
          navContact: "Liên hệ",
          localeLabel: "Ngôn ngữ",
          audioToggleLabel: "Âm thanh ambient",
          audioPopoverLabel: "Trình phát âm thanh ambient",
          audioHeading: "Web Audio · Tổng hợp trực tiếp",
          audioFallback: "Âm nền",
          play: "Phát",
          pause: "Tạm dừng",
          volume: "Âm lượng",
          noTrack: "Chưa có bản nhạc nào.",
          audioBlocked: "Trình duyệt đang chặn âm thanh. Hãy cho phép âm thanh rồi thử lại.",
          footerSuffix: "Hồ sơ biên tập & Mục lục dự án",
          privacy: "Quyền riêng tư",
        }
      : {
          colophon: "№ 04 · PAPER EDITION 2026",
          navLabel: "Main navigation",
          homeAria: "Nian — Back to index",
          navIndex: "Index",
          navAbout: "About",
          navContact: "Contact",
          localeLabel: "Language",
          audioToggleLabel: "Ambient audio",
          audioPopoverLabel: "Ambient audio player",
          audioHeading: "Web Audio · Synthesized live",
          audioFallback: "Ambient",
          play: "Play",
          pause: "Pause",
          volume: "Volume",
          noTrack: "No tracks published yet.",
          audioBlocked: "The browser blocked audio playback. Allow audio and try again.",
          footerSuffix: "Editorial Dossier & Paper Index",
          privacy: "Privacy",
        };

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    setToast(message);
    toastTimerRef.current = window.setTimeout(() => setToast(""), 3200);
  }, []);

  useEffect(() => {
    audioRef.current = new AudioController();
    return () => {
      audioRef.current?.dispose();
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Warm the lazy dialog chunks after first paint so About and Contact open
  // immediately from any route, including long case-study pages.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void import("./about-modal");
      void import("@/features/contact/contact-panel");
    }, 900);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!audioPlaying || !currentTrack) return;
    const timer = window.setInterval(() => {
      setMusicElapsed((elapsed) => {
        if (elapsed + 0.25 >= currentTrack.durationSeconds) {
          if (tracks.length > 0) {
            setTrackIndex((index) => (index + 1) % tracks.length);
          }
          return 0;
        }
        return elapsed + 0.25;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [audioPlaying, currentTrack, tracks.length]);

  const restartSelectedTrack = useEffectEvent(() => {
    if (!audioPlaying || !currentTrack) return;
    void audioRef.current?.play(currentTrack, musicElapsed).catch(() => {
      setAudioPlaying(false);
      showToast(copy.audioBlocked);
    });
  });

  useEffect(() => {
    restartSelectedTrack();
  }, [trackIndex]);

  useEffect(() => {
    if (!audioOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (
        audioControlsRef.current &&
        event.target instanceof Node &&
        !audioControlsRef.current.contains(event.target)
      ) {
        setAudioOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setAudioOpen(false);
        audioToggleBtnRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [audioOpen]);

  const openAbout = useCallback(() => {
    setAudioOpen(false);
    setContactOpen(false);
    setAboutOpen(true);
  }, []);

  const openContact = useCallback((project?: ContactTarget) => {
    setAudioOpen(false);
    setAboutOpen(false);
    setContactProject(project);
    setContactOpen(true);
  }, []);

  const shellContextValue = useMemo(() => ({ openAbout, openContact }), [openAbout, openContact]);

  function handlePlayPause() {
    if (!currentTrack) {
      showToast(copy.noTrack);
      return;
    }
    if (audioPlaying) {
      void audioRef.current?.pause();
      setAudioPlaying(false);
      return;
    }
    setAudioPlaying(true);
    void audioRef.current?.play(currentTrack, musicElapsed).catch(() => {
      setAudioPlaying(false);
      showToast(copy.audioBlocked);
    });
  }

  function handleSelectTrack(index: number) {
    const chosen = tracks[index];
    if (!chosen) return;
    setTrackIndex(index);
    setMusicElapsed(0);
    setAudioPlaying(true);
    void audioRef.current?.play(chosen, 0).catch(() => {
      setAudioPlaying(false);
      showToast(copy.audioBlocked);
    });
  }

  function handleVolumeChange(next: number) {
    setVolume(next);
    audioRef.current?.setVolume(next);
  }

  const locationLabel =
    locale === "vi"
      ? profile.location
      : profile.location === "Việt Nam"
        ? "Vietnam"
        : profile.location;
  const viHref = buildLocaleHref(pathname, locale, "vi");
  const enHref = buildLocaleHref(pathname, locale, "en");

  return (
    <EditorialShellContext.Provider value={shellContextValue}>
      <header className="masthead">
        <div className="masthead-inner">
          <div className="brand-group">
            <Link href={`/${locale}`} className="wordmark" aria-label={copy.homeAria}>
              Nian
            </Link>
            <span className="colophon-tag">{profile.heroEyebrow.trim() || copy.colophon}</span>
          </div>

          <nav className="nav-links" aria-label={copy.navLabel}>
            <Link
              href={`/${locale}`}
              className="nav-btn"
              aria-current={isIndex ? "page" : undefined}
            >
              {copy.navIndex}
            </Link>
            <button type="button" className="nav-btn" aria-haspopup="dialog" onClick={openAbout}>
              {copy.navAbout}
            </button>
            <button
              type="button"
              className="nav-btn"
              aria-haspopup="dialog"
              onClick={() => openContact()}
            >
              {copy.navContact}
            </button>
          </nav>

          <div className="rail-controls" ref={audioControlsRef}>
            <button
              type="button"
              ref={audioToggleBtnRef}
              className={`pill-control${audioPlaying ? " is-playing" : ""}`}
              onClick={() => setAudioOpen((prev) => !prev)}
              aria-expanded={audioOpen}
              aria-controls="audio-popover"
              aria-label={copy.audioToggleLabel}
            >
              <span className="sound-bars" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span className="audio-btn-text">
                {audioPlaying && currentTrack ? currentTrack.title : copy.audioFallback}
              </span>
            </button>

            <div className="locale-switch" role="group" aria-label={copy.localeLabel}>
              <Link
                href={viHref}
                hrefLang="vi"
                className="locale-btn"
                aria-current={locale === "vi" ? "page" : undefined}
                onClick={() => rememberManualLocale("vi")}
              >
                VI
              </Link>
              <Link
                href={enHref}
                hrefLang="en"
                className="locale-btn"
                aria-current={locale === "en" ? "page" : undefined}
                onClick={() => rememberManualLocale("en")}
              >
                EN
              </Link>
            </div>

            {audioOpen ? (
              <div
                className="audio-popover"
                id="audio-popover"
                role="dialog"
                aria-label={copy.audioPopoverLabel}
              >
                <div className="audio-head">
                  <span className="audio-title-label">{copy.audioHeading}</span>
                  <span className="audio-timecode">{formatTime(musicElapsed)}</span>
                </div>

                {tracks.length > 0 ? (
                  <div className="track-list">
                    {tracks.map((track, idx) => (
                      <button
                        key={track.id}
                        type="button"
                        className={`track-item${idx === trackIndex ? " is-active" : ""}`}
                        onClick={() => handleSelectTrack(idx)}
                      >
                        <span>
                          <span className="track-name">{track.title}</span>
                          <span className="track-sub">{track.artist}</span>
                        </span>
                        <span className="track-dot" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="audio-empty">{copy.noTrack}</p>
                )}

                <div className="audio-controls-row">
                  <button
                    type="button"
                    className="btn-ink-sm"
                    aria-pressed={audioPlaying}
                    onClick={handlePlayPause}
                  >
                    {audioPlaying ? copy.pause : copy.play}
                  </button>
                  <label className="vol-wrap">
                    <span>{copy.volume}</span>
                    <input
                      type="range"
                      className="vol-slider"
                      min="0"
                      max="1"
                      step="0.02"
                      value={volume}
                      aria-label={copy.volume}
                      onChange={(event) => handleVolumeChange(Number(event.target.value))}
                    />
                  </label>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      {children}

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>
            © 2026 {profile.displayName} · {copy.footerSuffix}
          </span>
          <div className="footer-links">
            {socialLinks.map((social) => (
              <a
                key={social.id}
                href={social.url}
                target={social.url.startsWith("http") ? "_blank" : undefined}
                rel={social.url.startsWith("http") ? "noopener noreferrer" : undefined}
              >
                {social.label} <Icon name="arrow" />
              </a>
            ))}
            <a href={`mailto:${profile.email}`}>{profile.email}</a>
            <Link href={`/${locale}/privacy`}>{copy.privacy}</Link>
            <button type="button" onClick={openAbout}>
              {copy.navAbout}
            </button>
          </div>
        </div>
      </footer>

      {aboutOpen ? (
        <AboutModal
          locale={locale}
          about={about}
          profile={{ ...profile, location: locationLabel }}
          socialLinks={socialLinks}
          capabilities={capabilities}
          onClose={() => setAboutOpen(false)}
          onOpenContact={() => openContact()}
        />
      ) : null}

      {contactOpen ? (
        <ContactPanel
          locale={locale}
          turnstileSiteKey={turnstileSiteKey}
          profileEmail={profile.email}
          {...(contactProject
            ? { projectId: contactProject.id, projectTitle: contactProject.title }
            : {})}
          onClose={() => setContactOpen(false)}
        />
      ) : null}

      {toast ? (
        <div className="editorial-toast" role="status" aria-live="polite">
          {toast}
        </div>
      ) : null}
    </EditorialShellContext.Provider>
  );
}

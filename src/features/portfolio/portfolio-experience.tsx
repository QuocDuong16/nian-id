"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import type { BodyKey } from "@/db/schema";
import type { PortfolioExperiencePayload } from "@/features/portfolio/types";
import { AudioController } from "@/features/universe/audio/audio-controller";
import type {
  RotationMode,
  UniverseController,
  UniverseMode,
} from "@/features/universe/scene/create-universe";
import BabylonCanvas from "@/features/universe/ui/babylon-canvas";

const AboutModal = dynamic(() => import("./about-modal").then((module) => module.AboutModal), {
  ssr: false,
});
const ContactPanel = dynamic(
  () => import("@/features/contact/contact-panel").then((module) => module.ContactPanel),
  { ssr: false },
);

type PortfolioExperienceProps = {
  payload: PortfolioExperiencePayload;
  contactToken: string;
};

function formatTime(seconds: number) {
  const value = Math.max(0, Math.floor(seconds));
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}

export function PortfolioExperience({ payload, contactToken }: PortfolioExperienceProps) {
  const { locale } = payload;
  const controllerRef = useRef<UniverseController | null>(null);
  const audioRef = useRef<AudioController | null>(null);
  const rotationModeRef = useRef<RotationMode>("realtime");
  const [sceneState, setSceneState] = useState<"loading" | "ready" | "error">("loading");
  const [selectedBody, setSelectedBody] = useState<BodyKey | null>(null);
  const [mode, setModeState] = useState<UniverseMode>("solar");
  const [aboutOpen, setAboutOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [showOrbits, setShowOrbits] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showAsteroids, setShowAsteroids] = useState(true);
  const [rotationMode, setRotationModeState] = useState<RotationMode>("realtime");
  const [trackIndex, setTrackIndex] = useState(0);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicElapsed, setMusicElapsed] = useState(0);
  const [volume, setVolume] = useState(35);
  const [toast, setToast] = useState("");

  const projectByBody = useMemo(
    () =>
      new Map(
        payload.projects
          .filter((project) => project.bodyKey)
          .map((project) => [project.bodyKey, project]),
      ),
    [payload.projects],
  );
  const selectedProject = selectedBody ? projectByBody.get(selectedBody) : undefined;
  const currentTrack = payload.tracks[trackIndex];

  const copy =
    locale === "vi"
      ? {
          work: "Dự án",
          about: "Giới thiệu",
          contact: "Liên hệ",
          orbit: "Quỹ đạo",
          galaxy: "Thiên hà",
          selected: "Quỹ đạo tiêu biểu",
          explore: "Khám phá dự án",
          conversation: "Bắt đầu trò chuyện",
          drag: "Kéo vũ trụ · Chọn một hành tinh",
          projectOrbit: "Quỹ đạo dự án",
          caseStudy: "Xem case study",
          ask: "Trao đổi về dự án",
          role: "Vai trò",
          year: "Năm",
          focus: "Trọng tâm",
          status: "Trạng thái",
          impact: "Điều tạo khác biệt",
          live: "Vị trí trực tiếp · JPL Horizons · tỉ lệ trình bày · tự quay theo chu kỳ thực",
          approximate: "Chế độ gần đúng · đang chờ ephemeris mới · tự quay theo chu kỳ thực",
          load: "Đang đưa những ý tưởng vào đúng quỹ đạo…",
          sceneError:
            "Thiết bị này chưa thể khởi tạo WebGL. Nội dung dự án vẫn hoạt động bình thường.",
          reset: "Đặt lại góc nhìn",
          fullscreen: "Toàn màn hình",
          close: "Đóng",
          aboutScene: "Điều khiển không gian",
          homeView: "Góc nhìn chính",
          labels: "Nhãn",
          dust: "Vành đai tiểu hành tinh",
          rotationRealtime: "Tự quay · 1×",
          rotationPresentation: "Trình diễn · 300×",
          rotationBasis: "Tự quay theo chu kỳ thực, không phải hướng bề mặt IAU/SPICE chính xác",
          enablePresentation: "Bật tốc độ tự quay trình diễn 300×",
          enableRealtime: "Trở về tốc độ tự quay thời gian thực",
          liveScene: "Live scene",
          quietFrequencies: "Tần số yên tĩnh của Nian",
        }
      : {
          work: "Work",
          about: "About",
          contact: "Contact",
          orbit: "Orbit",
          galaxy: "Galaxy",
          selected: "Selected orbits",
          explore: "Explore selected work",
          conversation: "Start a conversation",
          drag: "Drag the universe · Pick a planet",
          projectOrbit: "Project orbit",
          caseStudy: "View case study",
          ask: "Ask about it",
          role: "Role",
          year: "Year",
          focus: "Focus",
          status: "Status",
          impact: "What moved the needle",
          live: "Live positions · JPL Horizons · visual scale · rotation based on real period",
          approximate: "Approximate mode · awaiting ephemeris · rotation based on real period",
          load: "Putting a few ideas into the right orbit…",
          sceneError: "This device could not start WebGL. Project content remains fully available.",
          reset: "Reset view",
          fullscreen: "Fullscreen",
          close: "Close",
          aboutScene: "Scene controls",
          homeView: "Home view",
          labels: "Labels",
          dust: "Asteroid belt",
          rotationRealtime: "Rotation · 1×",
          rotationPresentation: "Presentation · 300×",
          rotationBasis: "Rotation based on real period, not exact IAU/SPICE surface orientation",
          enablePresentation: "Enable 300× presentation rotation",
          enableRealtime: "Return to real-time rotation",
          liveScene: "Live scene",
          quietFrequencies: "Nian's quiet frequencies",
        };

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  }, []);

  const handleController = useCallback((controller: UniverseController | null) => {
    controllerRef.current = controller;
    controller?.setRotationMode(rotationModeRef.current);
  }, []);
  const handleReady = useCallback(() => setSceneState("ready"), []);
  const handleError = useCallback(() => setSceneState("error"), []);
  const selectBody = useCallback(
    (bodyKey: BodyKey) => {
      setSelectedBody(bodyKey);
      setProjectMenuOpen(false);
      if (!projectByBody.has(bodyKey)) {
        showToast(
          locale === "vi"
            ? "Hành tinh này chưa được gắn với một dự án."
            : "This body is not mapped to a project yet.",
        );
      }
    },
    [locale, projectByBody, showToast],
  );

  function focusProject(bodyKey: BodyKey) {
    setSelectedBody(bodyKey);
    setProjectMenuOpen(false);
    controllerRef.current?.focusBody(bodyKey);
  }

  function resetCamera() {
    setSelectedBody(null);
    controllerRef.current?.resetCamera();
  }

  function setMode(next: UniverseMode) {
    setModeState(next);
    setSelectedBody(null);
    controllerRef.current?.setMode(next);
    showToast(
      next === "solar" ? copy.live : locale === "vi" ? "Góc nhìn Dải Ngân Hà" : "Milky Way view",
    );
  }

  function toggleRotationMode() {
    const next: RotationMode = rotationMode === "realtime" ? "presentation" : "realtime";
    rotationModeRef.current = next;
    setRotationModeState(next);
    controllerRef.current?.setRotationMode(next);
    showToast(next === "presentation" ? copy.rotationPresentation : copy.rotationRealtime);
  }

  useEffect(() => {
    audioRef.current = new AudioController();
    return () => audioRef.current?.dispose();
  }, []);

  useEffect(() => {
    if (!musicPlaying || !currentTrack) return;
    const timer = window.setInterval(() => {
      setMusicElapsed((elapsed) => {
        if (elapsed + 0.25 >= currentTrack.durationSeconds) {
          setTrackIndex((index) => (index + 1) % payload.tracks.length);
          return 0;
        }
        return elapsed + 0.25;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [currentTrack, musicPlaying, payload.tracks.length]);

  useEffect(() => {
    if (!musicPlaying || !currentTrack) return;
    void audioRef.current?.play(currentTrack, musicElapsed).catch(() => {
      setMusicPlaying(false);
      showToast(
        locale === "vi" ? "Trình duyệt đang chặn âm thanh." : "The browser blocked audio playback.",
      );
    });
    // Restart audio only when the selected track changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackIndex]);

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement).matches("input, textarea, [contenteditable='true']"))
        return;
      const key = event.key.toLowerCase();
      if (key === "h") resetCamera();
      else if (key === "g") setMode("galaxy");
      else if (key === "s") setMode("solar");
      else if (key === "r") toggleRotationMode();
      else if (key === "o") {
        setShowOrbits((value) => {
          controllerRef.current?.setOrbits(!value);
          return !value;
        });
      } else if (key === "l") {
        setShowLabels((value) => {
          controllerRef.current?.setLabels(!value);
          return !value;
        });
      } else if (event.key === "Escape") {
        setAboutOpen(false);
        setContactOpen(false);
        setProjectMenuOpen(false);
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });

  async function toggleMusic() {
    if (!currentTrack) return;
    if (musicPlaying) await audioRef.current?.pause();
    else await audioRef.current?.play(currentTrack, musicElapsed);
    setMusicPlaying((value) => !value);
  }

  function changeTrack(delta: number) {
    if (payload.tracks.length === 0) return;
    const next = (trackIndex + delta + payload.tracks.length) % payload.tracks.length;
    setTrackIndex(next);
    setMusicElapsed(0);
  }

  return (
    <div
      className={`portfolio-shell ${selectedProject ? "project-selected" : ""} ${contactOpen ? "contact-open" : ""} ${projectMenuOpen ? "project-menu-open" : ""}`}
    >
      <BabylonCanvas
        locale={locale}
        samples={payload.ephemeris.samples}
        onController={handleController}
        onSelectBody={selectBody}
        onReady={handleReady}
        onError={handleError}
      />
      <div className="vignette" />

      <header className="topbar glass">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true" />
          <div>
            <strong>Nian / Portfolio</strong>
            <span>{payload.profile.professionalTitle}</span>
          </div>
        </div>
        <nav
          className="main-nav"
          aria-label={locale === "vi" ? "Điều hướng chính" : "Main navigation"}
        >
          <button
            className="nav-btn active"
            onClick={() => (window.innerWidth <= 720 ? setProjectMenuOpen(true) : resetCamera())}
          >
            {copy.work}
          </button>
          <button className="nav-btn" onClick={() => setAboutOpen(true)}>
            {copy.about}
          </button>
          <button className="nav-btn" onClick={() => setContactOpen(true)}>
            {copy.contact}
          </button>
        </nav>
        <div className="mode-switch" aria-label={locale === "vi" ? "Chế độ quan sát" : "View mode"}>
          <button className={mode === "solar" ? "active" : ""} onClick={() => setMode("solar")}>
            <Icon name="orbit" /> {copy.orbit}
          </button>
          <button className={mode === "galaxy" ? "active" : ""} onClick={() => setMode("galaxy")}>
            <Icon name="galaxy" /> {copy.galaxy}
          </button>
        </div>
        <div className="spacer" />
        <Link
          className="locale-link"
          href={`/${locale === "vi" ? "en" : "vi"}`}
          hrefLang={locale === "vi" ? "en" : "vi"}
        >
          {locale === "vi" ? "EN" : "VI"}
        </Link>
        <button
          className="icon-btn"
          onClick={resetCamera}
          title={copy.reset}
          aria-label={copy.reset}
        >
          <Icon name="home" />
        </button>
        <button
          className="icon-btn"
          onClick={() => setAboutOpen(true)}
          title={copy.about}
          aria-label={copy.about}
        >
          <Icon name="user" />
        </button>
        <button
          className="icon-btn"
          onClick={() =>
            void (document.fullscreenElement
              ? document.exitFullscreen()
              : document.documentElement.requestFullscreen())
          }
          title={copy.fullscreen}
          aria-label={copy.fullscreen}
        >
          <Icon name="max" />
        </button>
      </header>

      <aside className="sidebar glass" aria-label={copy.selected}>
        <button
          className="panel-close close-projects"
          onClick={() => setProjectMenuOpen(false)}
          aria-label={copy.close}
        >
          <Icon name="close" />
        </button>
        <div className="sidebar-head">
          <div className="avatar-row">
            <div className="avatar">NN</div>
            <div className="identity">
              <strong>{payload.profile.displayName}</strong>
              <span>
                {payload.profile.location} · {payload.profile.timezone}
              </span>
            </div>
          </div>
          <div className="availability">
            <span className="status-dot" /> {payload.profile.availabilityLabel}
          </div>
        </div>
        <div className="section-title">
          <span>{copy.selected}</span>
          <span>
            {String(payload.projects.filter((project) => project.bodyKey).length).padStart(2, "0")}
          </span>
        </div>
        <div className="object-list">
          {payload.projects
            .filter((project) => project.bodyKey)
            .map((project) => (
              <button
                key={project.id}
                className={`object-btn ${selectedProject?.id === project.id ? "active" : ""}`}
                onClick={() => focusProject(project.bodyKey!)}
              >
                <span className={`object-dot body-${project.bodyKey}`} />
                <span className="object-copy">
                  <strong>{project.title}</strong>
                  <span>{project.shortSummary}</span>
                </span>
                <small>{project.index}</small>
              </button>
            ))}
        </div>
        <div className="sidebar-foot">
          {payload.socialLinks.map((social) => (
            <a
              key={social.id}
              className="social-link"
              href={social.url}
              target={social.url.startsWith("http") ? "_blank" : undefined}
              rel="noreferrer"
            >
              {social.label} <Icon name="arrow" />
            </a>
          ))}
        </div>
      </aside>

      <main className="hero">
        <p className="eyebrow">{payload.profile.heroEyebrow}</p>
        <h1>
          {payload.profile.heroTitle} <em>{payload.profile.heroAccent}</em>
        </h1>
        <p className="intro">{payload.profile.heroIntro}</p>
        <div className="hero-actions">
          <button
            className="primary-btn"
            onClick={() =>
              window.innerWidth <= 720
                ? setProjectMenuOpen(true)
                : focusProject(payload.projects[0]?.bodyKey ?? "sun")
            }
          >
            {copy.explore} <Icon name="arrow" />
          </button>
          <button className="ghost-btn" onClick={() => setContactOpen(true)}>
            <Icon name="message" /> {copy.conversation}
          </button>
        </div>
        <div className="hero-note">
          <span className="mouse" aria-hidden="true" /> {copy.drag}
        </div>
      </main>

      {selectedProject ? (
        <section className="info-panel glass" aria-live="polite">
          <div className="project-top">
            <span className="project-index">
              ORBIT {selectedProject.index} / {String(payload.projects.length).padStart(2, "0")}
            </span>
            <button className="panel-close" onClick={resetCamera} aria-label={copy.close}>
              <Icon name="close" />
            </button>
          </div>
          <div className="info-kicker">{selectedProject.category}</div>
          <h2>{selectedProject.title}</h2>
          <p className="info-description">{selectedProject.description}</p>
          <div className="project-tags">
            {selectedProject.tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
          <div className="project-highlight">
            <span>{copy.impact}</span>
            <p>{selectedProject.highlight}</p>
          </div>
          <div className="stats">
            <div className="stat">
              <span>{copy.role}</span>
              <b>{selectedProject.role}</b>
            </div>
            <div className="stat">
              <span>{copy.year}</span>
              <b>{selectedProject.year}</b>
            </div>
            <div className="stat">
              <span>{copy.focus}</span>
              <b>{selectedProject.focus}</b>
            </div>
            <div className="stat">
              <span>{copy.status}</span>
              <b>{selectedProject.statusLabel}</b>
            </div>
          </div>
          <div className="distance-row">
            <span>{copy.projectOrbit}</span>
            <b>{selectedProject.orbitLabel}</b>
          </div>
          <div className="project-actions">
            <Link className="project-link primary" href={`/${locale}/work/${selectedProject.slug}`}>
              {copy.caseStudy} <Icon name="arrow" />
            </Link>
            <button className="project-link" onClick={() => setContactOpen(true)}>
              {copy.ask} <Icon name="message" />
            </button>
          </div>
        </section>
      ) : null}

      {currentTrack ? (
        <section className="controls glass" aria-label={copy.quietFrequencies}>
          <div className="now-playing">
            <div
              className="album-art"
              style={{ filter: `hue-rotate(${currentTrack.hue}deg)` }}
              aria-hidden="true"
            />
            <div className="track-copy">
              <div className="track-label">{copy.quietFrequencies}</div>
              <div className="track-title">{currentTrack.title}</div>
              <div className="track-artist">{currentTrack.artist}</div>
              <div className="music-progress">
                <span>{formatTime(musicElapsed)}</span>
                <input
                  type="range"
                  min={0}
                  max={currentTrack.durationSeconds}
                  value={Math.min(musicElapsed, currentTrack.durationSeconds)}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    setMusicElapsed(next);
                    audioRef.current?.seek(next);
                  }}
                  aria-label={locale === "vi" ? "Tiến trình bài nhạc" : "Track progress"}
                />
                <span>{formatTime(currentTrack.durationSeconds)}</span>
              </div>
            </div>
          </div>
          <div className="music-transport">
            <button
              className="music-btn"
              onClick={() => changeTrack(-1)}
              aria-label={locale === "vi" ? "Bài trước" : "Previous track"}
            >
              <Icon name="prev" />
            </button>
            <button
              className="music-btn play"
              onClick={() => void toggleMusic()}
              aria-label={musicPlaying ? "Pause" : "Play"}
              aria-pressed={musicPlaying}
            >
              <Icon name={musicPlaying ? "pause" : "play"} />
            </button>
            <button
              className="music-btn"
              onClick={() => changeTrack(1)}
              aria-label={locale === "vi" ? "Bài tiếp" : "Next track"}
            >
              <Icon name="next" />
            </button>
            <div className={`music-bars ${musicPlaying ? "playing" : ""}`} aria-hidden="true">
              {Array.from({ length: 7 }, (_, index) => (
                <i key={index} />
              ))}
            </div>
            <label className="volume-control">
              <Icon name="volume" />
              <input
                type="range"
                min={0}
                max={100}
                value={volume}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  setVolume(next);
                  audioRef.current?.setVolume(next / 100);
                }}
                aria-label={locale === "vi" ? "Âm lượng" : "Volume"}
              />
            </label>
          </div>
          <div className="scene-tools">
            <button
              className={`chip ${showOrbits ? "active" : ""}`}
              onClick={() => {
                const next = !showOrbits;
                setShowOrbits(next);
                controllerRef.current?.setOrbits(next);
              }}
              aria-label={copy.orbit}
              title={copy.orbit}
            >
              <Icon name="orbit" />
            </button>
            <button
              className={`chip ${showLabels ? "active" : ""}`}
              onClick={() => {
                const next = !showLabels;
                setShowLabels(next);
                controllerRef.current?.setLabels(next);
              }}
              aria-label={copy.labels}
              title={copy.labels}
            >
              <Icon name="label" />
            </button>
            <button
              className={`chip ${showAsteroids ? "active" : ""}`}
              onClick={() => {
                const next = !showAsteroids;
                setShowAsteroids(next);
                controllerRef.current?.setAsteroids(next);
              }}
              aria-label={copy.dust}
              title={copy.dust}
            >
              <Icon name="asteroids" />
            </button>
          </div>
        </section>
      ) : null}

      <div className="scene-telemetry">
        <span className="scene-caption">
          {payload.ephemeris.status === "live" ? copy.live : copy.approximate}
        </span>
        <button
          className={`rotation-speed ${rotationMode === "presentation" ? "presentation" : ""}`}
          onClick={toggleRotationMode}
          disabled={sceneState !== "ready"}
          aria-pressed={rotationMode === "presentation"}
          aria-label={
            rotationMode === "presentation" ? copy.enableRealtime : copy.enablePresentation
          }
          title={copy.rotationBasis}
        >
          <i aria-hidden="true" />
          <span aria-live="polite">
            {rotationMode === "presentation" ? copy.rotationPresentation : copy.rotationRealtime}
          </span>
        </button>
      </div>
      <button
        className="chat-toggle"
        onClick={() => setContactOpen(true)}
        aria-label={copy.contact}
        aria-expanded={contactOpen}
      >
        <Icon name="message" />
      </button>

      {contactOpen ? (
        <ContactPanel
          locale={locale}
          formToken={contactToken}
          {...(selectedProject
            ? { projectId: selectedProject.id, projectTitle: selectedProject.title }
            : {})}
          onClose={() => setContactOpen(false)}
        />
      ) : null}

      {aboutOpen ? (
        <AboutModal locale={locale} about={payload.about} onClose={() => setAboutOpen(false)} />
      ) : null}

      <div className={`toast glass ${toast ? "show" : ""}`} role="status">
        {toast || "—"}
      </div>
      {sceneState !== "ready" ? (
        <div className={`loader ${sceneState === "error" ? "error" : ""}`}>
          {sceneState === "loading" ? (
            <div className="orbit-loader">
              <i />
            </div>
          ) : null}
          <p>{sceneState === "error" ? copy.sceneError : copy.load}</p>
        </div>
      ) : null}
    </div>
  );
}

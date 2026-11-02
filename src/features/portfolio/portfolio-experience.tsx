"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import type { BodyKey } from "@/db/schema";
import type { PortfolioExperiencePayload } from "@/features/portfolio/types";
import { AudioController } from "@/features/universe/audio/audio-controller";
import { LocaleSwitchLink } from "@/features/portfolio/locale-switch-link";
import { useDialog } from "@/features/portfolio/use-dialog";
import type {
  RotationMode,
  TimelineState,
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

const TIMELINE_SPEEDS = [
  { value: 60, vi: "1 phút/giây", en: "1 minute/second" },
  { value: 3_600, vi: "1 giờ/giây", en: "1 hour/second" },
  { value: 21_600, vi: "6 giờ/giây", en: "6 hours/second" },
  { value: 86_400, vi: "1 ngày/giây", en: "1 day/second" },
  { value: 604_800, vi: "1 tuần/giây", en: "1 week/second" },
] as const;

function useNarrowViewport() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 899px)");
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return narrow;
}

export function PortfolioExperience({ payload, contactToken }: PortfolioExperienceProps) {
  const { locale } = payload;
  const controllerRef = useRef<UniverseController | null>(null);
  const audioRef = useRef<AudioController | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const rotationModeRef = useRef<RotationMode>("realtime");
  const narrow = useNarrowViewport();
  const [sceneState, setSceneState] = useState<"loading" | "ready" | "error">("loading");
  const [selectedBody, setSelectedBody] = useState<BodyKey | null>(null);
  const [mode, setModeState] = useState<UniverseMode>("solar");
  const [aboutOpen, setAboutOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [showOrbits, setShowOrbits] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showAsteroids, setShowAsteroids] = useState(true);
  const [rotationMode, setRotationModeState] = useState<RotationMode>("realtime");
  const [trackIndex, setTrackIndex] = useState(0);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicElapsed, setMusicElapsed] = useState(0);
  const [volume, setVolume] = useState(35);
  const [toast, setToast] = useState("");
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [timelinePlaying, setTimelinePlaying] = useState(false);
  const [timelineSpeed, setTimelineSpeed] = useState<number>(86_400);
  const [timelineEpoch, setTimelineEpoch] = useState(() => Date.now());

  const projectByBody = useMemo(
    () =>
      new Map(
        payload.projects
          .filter((project) => project.bodyKey)
          .map((project) => [project.bodyKey, project]),
      ),
    [payload.projects],
  );
  const mappedProjects = useMemo(
    () => payload.projects.filter((project) => project.bodyKey),
    [payload.projects],
  );
  const priorityBodies = useMemo(
    () =>
      mappedProjects
        .map((project) => project.bodyKey)
        .filter((key): key is BodyKey => key !== null),
    [mappedProjects],
  );
  const selectedProject = selectedBody ? projectByBody.get(selectedBody) : undefined;
  const currentTrack = payload.tracks[trackIndex];
  const timelineMin = useMemo(() => Date.UTC(new Date().getUTCFullYear(), 0, 1), []);
  const timelineMax = useMemo(() => Date.UTC(new Date().getUTCFullYear(), 11, 31, 23, 59, 59), []);
  const timelineDateLabel = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    });
    return formatter.format(new Date(timelineEpoch));
  }, [locale, timelineEpoch]);

  const copy =
    locale === "vi"
      ? {
          work: "Dự án",
          about: "Giới thiệu",
          contact: "Liên hệ",
          orbit: "Quỹ đạo",
          galaxy: "Thiên hà",
          projectsTitle: "Dự án tiêu biểu",
          projectsCount: (count: number) => `${count} dự án`,
          emptyProjects: "Chưa có dự án nào được gắn với một hành tinh.",
          explore: "Khám phá dự án",
          conversation: "Bắt đầu trò chuyện",
          sceneHint: "Kéo để xoay · Chọn một hành tinh",
          projectOrbit: "Quỹ đạo dự án",
          caseStudy: "Xem case study",
          ask: "Trao đổi về dự án",
          role: "Vai trò",
          year: "Năm",
          focus: "Trọng tâm",
          status: "Trạng thái",
          impact: "Điều tạo khác biệt",
          live: "Vị trí trực tiếp · JPL Horizons · tỉ lệ trình bày",
          approximate: "Chế độ gần đúng · đang chờ ephemeris mới",
          timelineKepler: "Ngoài cửa sổ ephemeris · vị trí Kepler gần đúng",
          load: "Đang dựng quỹ đạo…",
          sceneError:
            "Thiết bị này chưa thể khởi tạo WebGL. Toàn bộ nội dung dự án vẫn hoạt động bình thường.",
          sceneErrorHint: "Dùng danh sách dự án bên cạnh.",
          reset: "Đặt lại",
          fullscreen: "Toàn màn hình",
          fullscreenError: "Trình duyệt không cho phép toàn màn hình lúc này.",
          close: "Đóng",
          aboutScene: "Điều khiển không gian",
          labels: "Nhãn",
          dust: "Vành đai",
          orbitLines: "Đường quỹ đạo",
          rotationRealtime: "Tự quay · 1×",
          rotationPresentation: "Trình diễn · 300×",
          rotationBasis: "Tự quay theo chu kỳ thực, không phải hướng bề mặt IAU/SPICE chính xác",
          enablePresentation: "Bật tốc độ tự quay trình diễn 300×",
          enableRealtime: "Trở về tốc độ tự quay thời gian thực",
          consoleLabel: "Điều khiển cảnh và nhạc",
          audioBlocked: "Trình duyệt đang chặn âm thanh. Hãy cho phép âm thanh rồi thử lại.",
          noTrack: "Chưa có bản nhạc nào được phát hành.",
          timelineTitle: "Máy thời gian",
          timelineHint: "Quan sát quỹ đạo theo thời gian mô phỏng",
          timelinePlay: "Chạy thời gian mô phỏng",
          timelinePause: "Tạm dừng thời gian mô phỏng",
          timelineSpeed: "Tốc độ",
          timelineNow: "Về hiện tại",
          timelineScrub: "Vệt thời gian mô phỏng",
          unmapped: "Hành tinh này chưa được gắn với một dự án.",
          play: "Phát nhạc",
          pause: "Tạm dừng nhạc",
          previousTrack: "Bài trước",
          nextTrack: "Bài tiếp",
          volume: "Âm lượng",
          trackProgress: "Tiến trình bài nhạc",
          viewMode: "Góc nhìn",
          layers: "Lớp hiển thị",
          tools: "Công cụ cảnh",
          social: "Liên kết bên ngoài",
        }
      : {
          work: "Work",
          about: "About",
          contact: "Contact",
          orbit: "Orbit",
          galaxy: "Galaxy",
          projectsTitle: "Selected work",
          projectsCount: (count: number) => `${count} projects`,
          emptyProjects: "No project is mapped to a body yet.",
          explore: "Explore selected work",
          conversation: "Start a conversation",
          sceneHint: "Drag to rotate · Pick a planet",
          projectOrbit: "Project orbit",
          caseStudy: "View case study",
          ask: "Ask about it",
          role: "Role",
          year: "Year",
          focus: "Focus",
          status: "Status",
          impact: "What moved the needle",
          live: "Live positions · JPL Horizons · visual scale",
          approximate: "Approximate mode · awaiting fresh ephemeris",
          timelineKepler: "Outside the ephemeris window · approximate Kepler positions",
          load: "Building the orbit…",
          sceneError:
            "This device could not start WebGL. All project content remains fully available.",
          sceneErrorHint: "Use the project list beside the scene.",
          reset: "Reset view",
          fullscreen: "Fullscreen",
          fullscreenError: "The browser did not allow fullscreen just now.",
          close: "Close",
          aboutScene: "Scene controls",
          labels: "Labels",
          dust: "Asteroid belt",
          orbitLines: "Orbit lines",
          rotationRealtime: "Rotation · 1×",
          rotationPresentation: "Presentation · 300×",
          rotationBasis: "Rotation based on real period, not exact IAU/SPICE surface orientation",
          enablePresentation: "Enable 300× presentation rotation",
          enableRealtime: "Return to real-time rotation",
          consoleLabel: "Scene and music controls",
          audioBlocked: "The browser blocked audio playback. Allow audio and try again.",
          noTrack: "No track has been published yet.",
          timelineTitle: "Time machine",
          timelineHint: "Watch the orbits evolve in simulated time",
          timelinePlay: "Run simulated time",
          timelinePause: "Pause simulated time",
          timelineSpeed: "Speed",
          timelineNow: "Back to now",
          timelineScrub: "Simulated time scrubber",
          unmapped: "This body is not mapped to a project yet.",
          play: "Play audio",
          pause: "Pause audio",
          previousTrack: "Previous track",
          nextTrack: "Next track",
          volume: "Volume",
          trackProgress: "Track progress",
          viewMode: "View mode",
          layers: "Visible layers",
          tools: "Scene tools",
          social: "External links",
        };

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    setToast(message);
    toastTimerRef.current = window.setTimeout(() => setToast(""), 2600);
  }, []);

  useEffect(
    () => () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    },
    [],
  );

  const handleController = useCallback((controller: UniverseController | null) => {
    controllerRef.current = controller;
    controller?.setRotationMode(rotationModeRef.current);
  }, []);
  const handleReady = useCallback(() => setSceneState("ready"), []);
  const handleError = useCallback(() => setSceneState("error"), []);
  const handleTimelineTick = useCallback((epochMs: number) => setTimelineEpoch(epochMs), []);

  const applyTimelineState = useCallback(
    (next: { open: boolean; playing: boolean; speed: number; epochMs: number }) => {
      const state: TimelineState = next.open
        ? { mode: "timeline", epochMs: next.epochMs, playing: next.playing, speed: next.speed }
        : { mode: "live" };
      controllerRef.current?.setTimelineState(state);
    },
    [],
  );

  function openTimeline() {
    const epochMs = Date.now();
    setTimelineOpen(true);
    setTimelinePlaying(false);
    setTimelineEpoch(epochMs);
    applyTimelineState({ open: true, playing: false, speed: timelineSpeed, epochMs });
  }

  function closeTimeline() {
    setTimelineOpen(false);
    setTimelinePlaying(false);
    applyTimelineState({ open: false, playing: false, speed: timelineSpeed, epochMs: Date.now() });
  }

  function toggleTimelinePlaying() {
    const playing = !timelinePlaying;
    setTimelinePlaying(playing);
    applyTimelineState({ open: true, playing, speed: timelineSpeed, epochMs: timelineEpoch });
  }

  function changeTimelineSpeed(speed: number) {
    setTimelineSpeed(speed);
    applyTimelineState({ open: true, playing: timelinePlaying, speed, epochMs: timelineEpoch });
  }

  function scrubTimeline(epochMs: number) {
    setTimelineEpoch(epochMs);
    applyTimelineState({ open: true, playing: timelinePlaying, speed: timelineSpeed, epochMs });
  }

  function jumpTimelineToNow() {
    const epochMs = Date.now();
    setTimelineEpoch(epochMs);
    applyTimelineState({ open: true, playing: timelinePlaying, speed: timelineSpeed, epochMs });
  }

  const selectBody = useCallback(
    (bodyKey: BodyKey) => {
      setSelectedBody(bodyKey);
      if (!projectByBody.has(bodyKey)) showToast(copy.unmapped);
    },
    [copy.unmapped, projectByBody, showToast],
  );

  function focusProject(bodyKey: BodyKey) {
    setSelectedBody(bodyKey);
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

  function toggleFullscreen() {
    void (
      document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
    ).catch(() => showToast(copy.fullscreenError));
  }

  function exploreWork() {
    const first = mappedProjects[0];
    if (!first?.bodyKey) {
      showToast(copy.emptyProjects);
      return;
    }
    focusProject(first.bodyKey);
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

  const restartSelectedTrack = useEffectEvent(() => {
    if (!musicPlaying || !currentTrack) return;
    void audioRef.current?.play(currentTrack, musicElapsed).catch(() => {
      setMusicPlaying(false);
      showToast(copy.audioBlocked);
    });
  });

  useEffect(() => {
    restartSelectedTrack();
  }, [trackIndex]);

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (aboutOpen || contactOpen || (narrow && selectedProject)) return;
      if (
        (event.target as HTMLElement).matches("input, textarea, select, [contenteditable='true']")
      )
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
        if (timelineOpen) closeTimeline();
        else if (selectedBody) resetCamera();
      } else if (key === "t") {
        if (timelineOpen) closeTimeline();
        else openTimeline();
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });

  async function toggleMusic() {
    if (!currentTrack) return;
    try {
      if (musicPlaying) await audioRef.current?.pause();
      else await audioRef.current?.play(currentTrack, musicElapsed);
      setMusicPlaying((value) => !value);
    } catch {
      setMusicPlaying(false);
      showToast(copy.audioBlocked);
    }
  }

  function changeTrack(delta: number) {
    if (payload.tracks.length === 0) return;
    const next = (trackIndex + delta + payload.tracks.length) % payload.tracks.length;
    setTrackIndex(next);
    setMusicElapsed(0);
  }

  const dossierRef = useDialog(Boolean(selectedProject) && narrow && !contactOpen, resetCamera, {
    restoreFocus: !contactOpen,
  });

  return (
    <div
      className={`atlas${selectedProject ? " has-selection" : ""}${narrow && selectedProject ? " dossier-open" : ""}`}
      data-scene-state={sceneState}
    >
      <header className="atlas-head">
        <Link className="wordmark" href={`/${locale}`}>
          <span className="wordmark-mark" aria-hidden="true" />
          <span className="wordmark-copy">
            <strong>Nian</strong>
            <span>{payload.profile.professionalTitle}</span>
          </span>
        </Link>
        <nav
          className="atlas-nav"
          aria-label={locale === "vi" ? "Điều hướng chính" : "Main navigation"}
        >
          <a href="#projects">{copy.work}</a>
          <button onClick={() => setAboutOpen(true)}>{copy.about}</button>
          <button onClick={() => setContactOpen(true)}>{copy.contact}</button>
        </nav>
        <div className="head-tools">
          <span className="availability">
            <i className="status-dot" aria-hidden="true" /> {payload.profile.availabilityLabel}
          </span>
          <LocaleSwitchLink
            locale={locale}
            href={`/${locale === "vi" ? "en" : "vi"}`}
            className="locale-link"
          />
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>
        <section className="hero" aria-labelledby="hero-title">
          <h1 id="hero-title">
            {payload.profile.heroTitle} <span>{payload.profile.heroAccent}</span>
          </h1>
          <p className="intro">{payload.profile.heroIntro}</p>
          <div className="hero-actions">
            <button
              className="btn-primary"
              onClick={exploreWork}
              disabled={mappedProjects.length === 0}
            >
              {copy.explore} <Icon name="arrow" />
            </button>
            <button className="btn-text" onClick={() => setContactOpen(true)}>
              {copy.conversation}
            </button>
          </div>
          <p className="hero-hint">{copy.sceneHint}</p>
        </section>

        <div className="atlas-body">
          <div className="atlas-margin">
            <section className="ledger" id="projects" aria-labelledby="projects-title">
              <div className="ledger-head">
                <h2 id="projects-title">{copy.projectsTitle}</h2>
                <span>{copy.projectsCount(mappedProjects.length)}</span>
              </div>
              <div className="ledger-list">
                {mappedProjects.length ? (
                  mappedProjects.map((project) => {
                    const key = project.bodyKey;
                    if (!key) return null;
                    const active = selectedProject?.id === project.id;
                    return (
                      <button
                        key={project.id}
                        className="ledger-row"
                        aria-pressed={active}
                        onClick={() => focusProject(key)}
                      >
                        <span className={`body-dot body-${key}`} aria-hidden="true" />
                        <span className="ledger-copy">
                          <strong>{project.title}</strong>
                          <span>
                            {project.role} · {project.year}
                          </span>
                        </span>
                        <Icon name="arrow" />
                      </button>
                    );
                  })
                ) : (
                  <p className="ledger-empty">{copy.emptyProjects}</p>
                )}
              </div>
            </section>

            <footer className="atlas-foot">
              <p className="foot-availability">
                <i className="status-dot" aria-hidden="true" /> {payload.profile.availabilityLabel}
              </p>
              <div className="social-row" role="group" aria-label={copy.social}>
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
              <div className="foot-meta">
                <span>
                  {payload.profile.location} · {payload.profile.timezone}
                </span>
                <a href={`mailto:${payload.profile.email}`}>{payload.profile.email}</a>
              </div>
            </footer>
          </div>

          <div className="plate">
            <div className="plate-scene">
              <BabylonCanvas
                locale={locale}
                samples={payload.ephemeris.samples}
                priorityBodies={priorityBodies}
                onController={handleController}
                onSelectBody={selectBody}
                onReady={handleReady}
                onError={handleError}
                onTimelineTick={handleTimelineTick}
              />
              <p className="plate-status">
                <i
                  className={`status-dot${payload.ephemeris.status === "live" ? "" : " is-quiet"}`}
                  aria-hidden="true"
                />
                {timelineOpen
                  ? copy.timelineKepler
                  : payload.ephemeris.status === "live"
                    ? copy.live
                    : copy.approximate}
              </p>
              <div className="view-switch" role="group" aria-label={copy.viewMode}>
                <button aria-pressed={mode === "solar"} onClick={() => setMode("solar")}>
                  {copy.orbit}
                </button>
                <button aria-pressed={mode === "galaxy"} onClick={() => setMode("galaxy")}>
                  {copy.galaxy}
                </button>
              </div>
              {sceneState !== "ready" ? (
                <div
                  className={`scene-note${sceneState === "error" ? " is-error" : ""}`}
                  role={sceneState === "error" ? "alert" : "status"}
                >
                  {sceneState === "error" ? (
                    <div className="scene-note-card">
                      <p>{copy.sceneError}</p>
                      <p className="scene-note-hint">{copy.sceneErrorHint}</p>
                    </div>
                  ) : (
                    <p>{copy.load}</p>
                  )}
                </div>
              ) : null}
              {timelineOpen ? (
                <section className="timeline-panel" aria-label={copy.timelineTitle}>
                  <div className="timeline-head">
                    <span className="timeline-title">
                      <Icon name="clock" /> {copy.timelineTitle}
                    </span>
                    <div className="timeline-head-actions">
                      <button
                        className="icon-btn"
                        onClick={toggleTimelinePlaying}
                        aria-pressed={timelinePlaying}
                        aria-label={timelinePlaying ? copy.timelinePause : copy.timelinePlay}
                        title={timelinePlaying ? copy.timelinePause : copy.timelinePlay}
                      >
                        <Icon name={timelinePlaying ? "pause" : "play"} />
                      </button>
                      <button className="icon-btn" onClick={closeTimeline} aria-label={copy.close}>
                        <Icon name="close" />
                      </button>
                    </div>
                  </div>
                  <p className="timeline-hint">{copy.timelineHint}</p>
                  <div className="timeline-date" aria-live="off">
                    <strong>{timelineDateLabel}</strong>
                    <span>UTC</span>
                  </div>
                  <input
                    className="timeline-scrub"
                    type="range"
                    min={timelineMin}
                    max={timelineMax}
                    step={3_600_000}
                    value={Math.min(Math.max(timelineEpoch, timelineMin), timelineMax)}
                    onChange={(event) => scrubTimeline(Number(event.target.value))}
                    aria-label={copy.timelineScrub}
                  />
                  <div className="timeline-meta">
                    <span className="timeline-bound">{new Date(timelineMin).getUTCFullYear()}</span>
                    <label className="timeline-speed">
                      <span>{copy.timelineSpeed}</span>
                      <select
                        value={timelineSpeed}
                        onChange={(event) => changeTimelineSpeed(Number(event.target.value))}
                      >
                        {TIMELINE_SPEEDS.map((speed) => (
                          <option key={speed.value} value={speed.value}>
                            {speed.value.toLocaleString(locale === "vi" ? "vi-VN" : "en-US")}× ·{" "}
                            {locale === "vi" ? speed.vi : speed.en}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button className="btn-text" onClick={jumpTimelineToNow}>
                      <Icon name="rewind" /> {copy.timelineNow}
                    </button>
                    <span className="timeline-bound">{new Date(timelineMax).getUTCFullYear()}</span>
                  </div>
                </section>
              ) : null}
              <div className={`toast${toast ? " is-visible" : ""}`} role="status">
                {toast || "\u00a0"}
              </div>
            </div>

            <section className="console" aria-label={copy.consoleLabel}>
              <div className="console-track">
                {currentTrack ? (
                  <>
                    <div className="transport">
                      <button
                        className="transport-btn"
                        onClick={() => changeTrack(-1)}
                        aria-label={copy.previousTrack}
                      >
                        <Icon name="prev" />
                      </button>
                      <button
                        className="transport-btn is-primary"
                        onClick={() => void toggleMusic()}
                        aria-pressed={musicPlaying}
                        aria-label={musicPlaying ? copy.pause : copy.play}
                      >
                        <Icon name={musicPlaying ? "pause" : "play"} />
                      </button>
                      <button
                        className="transport-btn"
                        onClick={() => changeTrack(1)}
                        aria-label={copy.nextTrack}
                      >
                        <Icon name="next" />
                      </button>
                    </div>
                    <div className="track-copy">
                      <strong>{currentTrack.title}</strong>
                      <span>{currentTrack.artist}</span>
                      <div className="track-line">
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
                          aria-label={copy.trackProgress}
                        />
                        <span>{formatTime(currentTrack.durationSeconds)}</span>
                      </div>
                    </div>
                    <label className="volume">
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
                        aria-label={copy.volume}
                      />
                    </label>
                  </>
                ) : (
                  <p className="console-empty">{copy.noTrack}</p>
                )}
              </div>
              <div className="console-meta">
                <button
                  className="btn-text"
                  onClick={() => (timelineOpen ? closeTimeline() : openTimeline())}
                  aria-pressed={timelineOpen}
                  title={`${copy.timelineTitle} (T)`}
                >
                  <Icon name="clock" /> {timelineOpen ? timelineDateLabel : copy.timelineTitle}
                </button>
                <button
                  className="btn-text"
                  onClick={toggleRotationMode}
                  disabled={sceneState !== "ready" || timelineOpen}
                  aria-pressed={rotationMode === "presentation"}
                  aria-label={`${
                    rotationMode === "presentation"
                      ? copy.rotationPresentation
                      : copy.rotationRealtime
                  } — ${
                    rotationMode === "presentation" ? copy.enableRealtime : copy.enablePresentation
                  }`}
                  title={copy.rotationBasis}
                >
                  <i
                    className={`rotation-dot${rotationMode === "presentation" ? " is-fast" : ""}`}
                    aria-hidden="true"
                  />
                  {rotationMode === "presentation"
                    ? copy.rotationPresentation
                    : copy.rotationRealtime}
                </button>
                <div className="console-layers" role="group" aria-label={copy.layers}>
                  <button
                    className="btn-text"
                    onClick={() => {
                      const next = !showOrbits;
                      setShowOrbits(next);
                      controllerRef.current?.setOrbits(next);
                    }}
                    aria-pressed={showOrbits}
                  >
                    {copy.orbitLines}
                  </button>
                  <button
                    className="btn-text"
                    onClick={() => {
                      const next = !showLabels;
                      setShowLabels(next);
                      controllerRef.current?.setLabels(next);
                    }}
                    aria-pressed={showLabels}
                  >
                    {copy.labels}
                  </button>
                  <button
                    className="btn-text"
                    onClick={() => {
                      const next = !showAsteroids;
                      setShowAsteroids(next);
                      controllerRef.current?.setAsteroids(next);
                    }}
                    aria-pressed={showAsteroids}
                  >
                    {copy.dust}
                  </button>
                </div>
                <div className="console-tools" role="group" aria-label={copy.tools}>
                  <button className="btn-text" onClick={resetCamera}>
                    {copy.reset}
                  </button>
                  <button className="btn-text" onClick={toggleFullscreen}>
                    {copy.fullscreen}
                  </button>
                </div>
              </div>
            </section>
          </div>

          {selectedProject ? (
            <section
              className={`project-dossier${narrow ? " is-sheet" : ""}`}
              id="project-detail"
              aria-live="polite"
              aria-labelledby="project-title"
              role={narrow && !contactOpen ? "dialog" : undefined}
              aria-modal={narrow && !contactOpen ? true : undefined}
              tabIndex={narrow ? -1 : undefined}
              ref={narrow ? dossierRef : undefined}
            >
              <div className="dossier-top">
                <span
                  className={`body-mark body-${selectedProject.bodyKey ?? "sun"}`}
                  aria-hidden="true"
                />
                <span className="dossier-category">{selectedProject.category}</span>
                <button
                  className="icon-btn dossier-close"
                  onClick={resetCamera}
                  aria-label={copy.close}
                >
                  <Icon name="close" />
                </button>
              </div>
              <h2 id="project-title">{selectedProject.title}</h2>
              <p className="dossier-description">{selectedProject.description}</p>
              {selectedProject.tags.length ? (
                <p className="dossier-tags">{selectedProject.tags.join(" · ")}</p>
              ) : null}
              <div className="dossier-actions">
                <Link className="btn-primary" href={`/${locale}/work/${selectedProject.slug}`}>
                  {copy.caseStudy} <Icon name="arrow" />
                </Link>
                <button className="btn-text" onClick={() => setContactOpen(true)}>
                  {copy.ask}
                </button>
              </div>
              <blockquote className="dossier-highlight">
                <span>{copy.impact}</span>
                <p>{selectedProject.highlight}</p>
              </blockquote>
              <dl className="dossier-facts">
                <div>
                  <dt>{copy.role}</dt>
                  <dd>{selectedProject.role}</dd>
                </div>
                <div>
                  <dt>{copy.year}</dt>
                  <dd>{selectedProject.year}</dd>
                </div>
                <div>
                  <dt>{copy.focus}</dt>
                  <dd>{selectedProject.focus}</dd>
                </div>
                <div>
                  <dt>{copy.status}</dt>
                  <dd>{selectedProject.statusLabel}</dd>
                </div>
              </dl>
              <p className="dossier-orbit">
                {copy.projectOrbit}: {selectedProject.orbitLabel}
              </p>
            </section>
          ) : null}
        </div>
      </main>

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
    </div>
  );
}

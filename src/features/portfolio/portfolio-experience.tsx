"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Icon } from "@/components/icon";
import type { BodyKey } from "@/db/schema";
import type { PortfolioExperiencePayload, PublicProject } from "@/features/portfolio/types";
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
  renderedAt: number;
  staticSky?: ReactNode;
};

type MappedProject = PublicProject & { bodyKey: BodyKey };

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

function readProjectHash() {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.hash.replace(/^#/, "")).get("project");
}

export function PortfolioExperience({
  payload,
  contactToken,
  renderedAt,
  staticSky,
}: PortfolioExperienceProps) {
  const { locale } = payload;
  const controllerRef = useRef<UniverseController | null>(null);
  const audioRef = useRef<AudioController | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const rotationModeRef = useRef<RotationMode>("realtime");
  const narrow = useNarrowViewport();

  const [sceneState, setSceneState] = useState<"loading" | "ready" | "error">("loading");
  const [sceneNotice, setSceneNotice] = useState<"webgl" | "context" | null>(null);
  const [sceneAttempt, setSceneAttempt] = useState(0);
  const [selectedBody, setSelectedBody] = useState<BodyKey | null>(null);
  const [exploreMode, setExploreMode] = useState(false);
  const [popover, setPopover] = useState<"sound" | "settings" | null>(null);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [hoverSlug, setHoverSlug] = useState<string | null>(null);
  const [mode, setModeState] = useState<UniverseMode>("solar");
  const [aboutOpen, setAboutOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [showOrbits, setShowOrbits] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showAsteroids, setShowAsteroids] = useState(true);
  const [settingsLayersOpen, setSettingsLayersOpen] = useState(false);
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

  const stageRef = useRef<HTMLDivElement>(null);
  const consoleRef = useRef<HTMLDivElement>(null);
  const indexListRef = useRef<HTMLUListElement>(null);
  const heroPrimaryRef = useRef<HTMLButtonElement>(null);
  const folioAsideRef = useRef<HTMLElement>(null);
  const folioTitleRef = useRef<HTMLHeadingElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const pendingFocusRef = useRef<HTMLElement | null>(null);
  const pendingExploreFocusRef = useRef<HTMLElement | null>(null);
  const historyPushedRef = useRef(false);
  const pendingSelectRef = useRef<string | null>(null);
  const selectedBodyRef = useRef<BodyKey | null>(null);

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
    () => payload.projects.filter((project): project is MappedProject => Boolean(project.bodyKey)),
    [payload.projects],
  );
  const projectBySlug = useMemo(
    () => new Map(mappedProjects.map((project) => [project.slug, project])),
    [mappedProjects],
  );
  const priorityBodies = useMemo(
    () => mappedProjects.map((project) => project.bodyKey),
    [mappedProjects],
  );
  const labelText = useMemo(() => {
    const entries = mappedProjects.map((project) => [project.bodyKey, project.title] as const);
    return Object.fromEntries(entries) as Partial<Record<BodyKey, string>>;
  }, [mappedProjects]);
  const selectedProject = selectedBody ? projectByBody.get(selectedBody) : undefined;
  const firstProject = mappedProjects[0];
  const selectedBodyRefSync = useCallback((bodyKey: BodyKey | null) => {
    selectedBodyRef.current = bodyKey;
  }, []);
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
  const timelineBoundLabels = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", {
      day: "2-digit",
      month: "short",
      timeZone: "UTC",
    });
    return {
      min: formatter.format(new Date(timelineMin)),
      max: formatter.format(new Date(timelineMax)),
    };
  }, [locale, timelineMin, timelineMax]);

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
          explore: "Khám phá quỹ đạo",
          exploreExit: "← Về phần giới thiệu",
          indexHint: "Mỗi dự án là một hành tinh — chọn một dự án bên dưới.",
          exploreNote:
            "Bạn đang ở chế độ khám phá — tự do xoay và chọn hành tinh, thoát bất cứ lúc nào.",
          exploreExitPill: "Thoát khám phá",
          secondary: (title: string) => `Xem ${title}`,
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
          sceneErrorHint: "Chọn một dự án từ danh sách bên dưới.",
          contextLost:
            "Bầu trời tạm dừng trong lúc WebGL khôi phục. Các dự án vẫn mở được bên dưới.",
          retry: "Thử lại",
          reset: "Đặt lại góc nhìn",
          close: "Đóng",
          aboutScene: "Điều khiển không gian",
          labels: "Nhãn",
          dust: "Vành đai",
          orbitLines: "Đường quỹ đạo",
          rotation: "Tự quay",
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
          sound: "Âm thanh",
          settings: "Cài đặt cảnh",
          rotationLabel: "Tự quay",
          expand: "Mở rộng hồ sơ",
          collapse: "Thu gọn hồ sơ",
          previousProject: "Dự án trước",
          nextProject: "Dự án tiếp",
          social: "Liên kết bên ngoài",
          indexSocial: "Liên kết",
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
          explore: "Explore the orbit",
          exploreExit: "← Back to the introduction",
          indexHint: "Every project is a planet — pick one below.",
          exploreNote:
            "You are exploring — rotate freely and pick a planet, leave whenever you like.",
          exploreExitPill: "Exit exploration",
          secondary: (title: string) => `View ${title}`,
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
          sceneErrorHint: "Pick a project from the index below.",
          contextLost: "The sky paused while WebGL restores. Projects remain available below.",
          retry: "Try again",
          reset: "Reset view",
          close: "Close",
          aboutScene: "Scene controls",
          labels: "Labels",
          dust: "Asteroid belt",
          orbitLines: "Orbit lines",
          rotation: "Rotation",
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
          sound: "Sound",
          settings: "Scene settings",
          rotationLabel: "Rotation",
          expand: "Expand dossier",
          collapse: "Collapse dossier",
          previousProject: "Previous project",
          nextProject: "Next project",
          social: "External links",
          indexSocial: "Links",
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
  const handleReady = useCallback(() => {
    setSceneState("ready");
    setSceneNotice(null);
    const pending = pendingSelectRef.current;
    if (pending) {
      pendingSelectRef.current = null;
      const project = projectBySlug.get(pending);
      if (project?.bodyKey) setSelectedBody(project.bodyKey);
    }
  }, [projectBySlug]);
  const handleError = useCallback(() => {
    setSceneState("error");
    setSceneNotice("webgl");
  }, []);
  const handleContextLost = useCallback(() => {
    setSceneState("error");
    setSceneNotice("context");
  }, []);
  const handleContextRestored = useCallback(() => {
    setSceneState("ready");
    setSceneNotice(null);
  }, []);
  const handleFlightSettled = useCallback(
    (durationMs: number) => {
      stageRef.current?.setAttribute("data-flight-ms", String(Math.round(durationMs)));
      // QA evidence: the projected screen bounds of every mapped body after the
      // camera settles, readable from the stage for framing assertions.
      const controller = controllerRef.current;
      if (!controller) return;
      const probe: Record<string, { cx: number; cy: number; r: number; rw: number }> = {};
      for (const project of mappedProjects) {
        const bounds = controller.getProjectedBodyBounds(project.bodyKey);
        if (bounds)
          probe[project.slug] = {
            cx: Math.round(bounds.cx),
            cy: Math.round(bounds.cy),
            r: Math.round(bounds.radiusPx),
            rw: Math.round(bounds.radiusWorld * 10) / 10,
          };
      }
      stageRef.current?.setAttribute("data-sky-bounds", JSON.stringify(probe));
    },
    [mappedProjects],
  );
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

  function openTimeline(epochMs: number) {
    // One panel at a time: the timeline owns the console corner while open.
    setPopover(null);
    setTimelineOpen(true);
    setTimelinePlaying(false);
    setTimelineEpoch(epochMs);
    applyTimelineState({ open: true, playing: false, speed: timelineSpeed, epochMs });
  }

  function closeTimeline(epochMs: number) {
    setTimelineOpen(false);
    setTimelinePlaying(false);
    applyTimelineState({ open: false, playing: false, speed: timelineSpeed, epochMs });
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

  function toggleRotationMode() {
    const next: RotationMode = rotationMode === "realtime" ? "presentation" : "realtime";
    rotationModeRef.current = next;
    setRotationModeState(next);
    controllerRef.current?.setRotationMode(next);
    showToast(next === "presentation" ? copy.rotationPresentation : copy.rotationRealtime);
  }

  function togglePopover(next: "sound" | "settings") {
    // One panel at a time: a popover closes the timeline when it opens.
    if (timelineOpen && popover !== next) closeTimeline(Date.now());
    setPopover((value) => (value === next ? null : next));
  }

  function setMode(next: UniverseMode) {
    setModeState(next);
    setSelectedBody(null);
    controllerRef.current?.setMode(next);
    if (next !== "solar") {
      showToast(locale === "vi" ? "Góc nhìn Dải Ngân Hà" : "Milky Way view");
      return;
    }
    // Mirror the sky-status line: the returned view is only "direct" when
    // the ephemeris agrees, and the scrubber keeps its own label — the toast
    // must never contradict the status shown in the same viewport.
    showToast(
      timelineOpen
        ? copy.timelineKepler
        : payload.ephemeris.status === "live"
          ? copy.live
          : copy.approximate,
    );
  }

  function toggleLayer(
    current: boolean,
    set: (value: boolean) => void,
    apply: (visible: boolean) => void,
  ) {
    const next = !current;
    set(next);
    apply(next);
  }

  function startExplore() {
    // Exploration is a full-stage state: a dossier that happens to be open
    // closes first instead of silently staying open underneath.
    if (selectedBody) closeFolio();
    setExploreMode(true);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (narrow) {
      document
        .getElementById("projects")
        ?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    } else if (sceneState === "ready") {
      // The mode change must be felt, not just read: one gentle pull-back
      // beat acknowledges the entry (a cut under reduced motion).
      controllerRef.current?.exploreBeat();
    }
    window.setTimeout(
      () => {
        indexListRef.current
          ?.querySelector<HTMLElement>(".sky-item")
          ?.focus({ preventScroll: true });
      },
      narrow ? 420 : 220,
    );
  }

  function exitExplore() {
    // The hero is hidden while exploring, so focusing the CTA before the
    // state commits silently drops focus onto body — the same commit-wait
    // pattern the folio close uses.
    pendingExploreFocusRef.current = heroPrimaryRef.current;
    setExploreMode(false);
    if (!narrow && sceneState === "ready" && !selectedBody) {
      controllerRef.current?.resetCamera();
    }
  }

  function pushSelectionHistory(slug: string) {
    if (historyPushedRef.current) {
      window.history.replaceState(null, "", `#project=${slug}`);
    } else if (!window.location.hash) {
      window.history.pushState(null, "", `#project=${slug}`);
      historyPushedRef.current = true;
    } else {
      window.history.replaceState(null, "", `#project=${slug}`);
    }
  }

  function closeFolio(options: { fromHistory?: boolean; restoreFocus?: boolean } = {}) {
    const restoreFocus = options.restoreFocus ?? !narrow;
    const closing = selectedProject;
    setSelectedBody(null);
    setSheetExpanded(false);
    if (!options.fromHistory) {
      if (historyPushedRef.current) {
        historyPushedRef.current = false;
        window.history.back();
      } else {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    }
    if (restoreFocus) {
      const trigger = lastTriggerRef.current;
      lastTriggerRef.current = null;
      const preferred =
        trigger?.isConnected && !folioAsideRef.current?.contains(trigger)
          ? trigger
          : ((closing
              ? indexListRef.current?.querySelector<HTMLElement>(
                  `.sky-item[data-slug="${closing.slug}"]`,
                )
              : null) ??
            indexListRef.current?.querySelector<HTMLElement>(".sky-item") ??
            null);
      // The legend is inert until React commits the closed state, so the
      // restore waits for that commit instead of racing it with a frame.
      pendingFocusRef.current = preferred;
    }
  }

  function openProject(project: MappedProject, options: { trigger?: HTMLElement | null } = {}) {
    if (options.trigger) lastTriggerRef.current = options.trigger;
    setSelectedBody(project.bodyKey);
    setPopover(null);
    pushSelectionHistory(project.slug);
  }

  function stepProject(delta: number) {
    if (!selectedProject) return;
    const index = mappedProjects.findIndex((project) => project.id === selectedProject.id);
    const next = mappedProjects[(index + delta + mappedProjects.length) % mappedProjects.length];
    if (next) openProject(next);
  }

  const selectBody = useCallback(
    (bodyKey: BodyKey) => {
      setSelectedBody(bodyKey);
      const project = projectByBody.get(bodyKey);
      if (!project) {
        showToast(copy.unmapped);
        return;
      }
      setPopover(null);
      pushSelectionHistory(project.slug);
    },
    [copy.unmapped, projectByBody, showToast],
  );

  // The scene may switch modes on its own — focusBody leaves the galaxy for a
  // solar body — and the view switch must follow the sky, not lead it. Silent:
  // the flight and the opened folio are the feedback.
  const handleSceneModeChange = useCallback((next: UniverseMode) => {
    setModeState(next);
  }, []);

  useEffect(() => {
    selectedBodyRefSync(selectedBody);
  }, [selectedBody, selectedBodyRefSync]);

  // Focus restore lands after the closed state commits: the legend is inert
  // while the folio exists, and focusing an inert target silently drops the
  // focus onto body.
  useEffect(() => {
    if (selectedBody) return;
    const target = pendingFocusRef.current;
    if (!target) return;
    pendingFocusRef.current = null;
    if (target.isConnected) target.focus({ preventScroll: true });
  }, [selectedBody]);

  // Same commit-wait rule for the explore exit: the hero is hidden until the
  // exploreMode=false commit lands, so the restore waits for it.
  useEffect(() => {
    if (exploreMode) return;
    const target = pendingExploreFocusRef.current;
    if (!target) return;
    pendingExploreFocusRef.current = null;
    if (target.isConnected) target.focus({ preventScroll: true });
  }, [exploreMode]);

  // Deep link on first paint: remember the slug and apply it once the scene is
  // alive. An unknown slug is cleaned out of the URL.
  useEffect(() => {
    const slug = readProjectHash();
    if (!slug) return;
    if (projectBySlug.has(slug)) {
      pendingSelectRef.current = slug;
    } else {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, [projectBySlug]);

  // Back/forward and manual hash edits drive the selection.
  useEffect(() => {
    const onHashChange = () => {
      const slug = readProjectHash();
      if (slug) {
        const project = projectBySlug.get(slug);
        if (project?.bodyKey) {
          if (selectedBodyRef.current !== project.bodyKey) {
            lastTriggerRef.current = null;
            setSelectedBody(project.bodyKey);
          }
          return;
        }
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
        return;
      }
      if (selectedBodyRef.current) {
        historyPushedRef.current = false;
        lastTriggerRef.current = null;
        // Browser Back is still a "close": restore focus to the row of the
        // project that just closed, after the closed state commits.
        const closingProject = [...projectByBody.values()].find(
          (project) => project.bodyKey === selectedBodyRef.current,
        );
        pendingFocusRef.current = closingProject
          ? (indexListRef.current?.querySelector<HTMLElement>(
              `.sky-item[data-slug="${closingProject.slug}"]`,
            ) ?? null)
          : null;
        setSelectedBody(null);
        setSheetExpanded(false);
      }
    };
    window.addEventListener("popstate", onHashChange);
    window.addEventListener("hashchange", onHashChange);
    return () => {
      window.removeEventListener("popstate", onHashChange);
      window.removeEventListener("hashchange", onHashChange);
    };
  }, [projectByBody, projectBySlug]);

  // Camera: focus follows the selection, reset returns to the composed system.
  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller || sceneState !== "ready") return;
    if (selectedBody) controller.focusBody(selectedBody);
    else controller.resetCamera();
  }, [selectedBody, sceneState]);

  // Safe area: the folio reserves the right edge on desktop; on mobile the
  // sheet is a modal over the full stage.
  useLayoutEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    if (narrow) {
      controller.setSafeArea({ left: 0, top: 0, right: 0, bottom: 0 });
      return;
    }
    const width = folioAsideRef.current?.getBoundingClientRect().width ?? 0;
    controller.setSafeArea({ left: 0, top: 0, right: selectedProject ? width : 0, bottom: 0 });
  }, [selectedProject, narrow, sceneState]);

  // Recompute the safe area when the viewport changes under an open folio.
  useEffect(() => {
    if (!selectedProject) return;
    const onResize = () => {
      const controller = controllerRef.current;
      if (!controller || narrow) return;
      const width = folioAsideRef.current?.getBoundingClientRect().width ?? 0;
      controller.setSafeArea({ right: width });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [selectedProject, narrow]);

  // Index ↔ sky: hovering or focusing a project names its body in the sky.
  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    const project = hoverSlug ? projectBySlug.get(hoverSlug) : null;
    controller.setHotBody(project?.bodyKey ?? null);
  }, [hoverSlug, projectBySlug, sceneState]);

  // Popovers close on outside pointerdown — except on the sky itself: dragging
  // or picking a body is stage work, not a dismissal, so the settings stay
  // reachable while the reader interacts with the scene.
  useEffect(() => {
    if (!popover) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      const consoleElement = consoleRef.current;
      if (consoleElement?.contains(target)) return;
      if (target instanceof Element && target.closest("canvas")) return;
      setPopover(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [popover]);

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

  // Scene keys re-attach in a LAYOUT effect: a passive effect races the
  // ready-commit (data-scene-state flips before the listener does) and a
  // keypress in that window would be swallowed by a stale "loading" closure.
  useLayoutEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (aboutOpen || contactOpen) return;
      const target = event.target as HTMLElement;
      const key = event.key.toLowerCase();

      // Escape is decided before the text-field guard: when the focus sits
      // in the timeline scrubber, the speed select or a slider, the owning
      // panel closes and focus returns to its control instead of the key
      // being swallowed.
      if (event.key === "Escape") {
        const consoleEl = consoleRef.current;
        if (consoleEl?.contains(target) && (popover || timelineOpen)) {
          const owner = consoleEl.querySelector<HTMLButtonElement>(
            popover === "sound"
              ? 'button[aria-controls="sound-popover"]'
              : popover === "settings"
                ? 'button[aria-controls="settings-popover"]'
                : 'button[aria-controls="timeline-panel"]',
          );
          if (popover) setPopover(null);
          else closeTimeline(Date.now());
          owner?.focus({ preventScroll: true });
          return;
        }
        if (popover) setPopover(null);
        else if (timelineOpen) closeTimeline(Date.now());
        else if (selectedBody) closeFolio();
        else if (exploreMode) exitExplore();
        return;
      }

      if (target.matches("input, textarea, select, [contenteditable='true']")) return;

      // On mobile the dossier is a dialog: useDialog owns its keys.
      if (narrow && selectedProject) return;
      // Before the scene is alive there is nothing to drive: flipping view,
      // layer or timeline state now would desync the settings panel and the
      // status line from the sky. H (focus the index) still works.
      if (sceneState !== "ready" && key !== "h") return;
      // On desktop an open folio is the active context: view, layer and
      // rotation keys are guarded so they cannot unmount the folio behind
      // the reader's back and strand the focus on body.
      if (selectedProject) {
        if (key === "h") closeFolio();
        return;
      }

      if (key === "g") setMode("galaxy");
      else if (key === "s") setMode("solar");
      else if (key === "r") toggleRotationMode();
      else if (key === "o") {
        toggleLayer(showOrbits, setShowOrbits, (visible) =>
          controllerRef.current?.setOrbits(visible),
        );
      } else if (key === "l") {
        toggleLayer(showLabels, setShowLabels, (visible) =>
          controllerRef.current?.setLabels(visible),
        );
      } else if (key === "h") {
        indexListRef.current
          ?.querySelector<HTMLElement>(".sky-item")
          ?.focus({ preventScroll: true });
      } else if (key === "t") {
        if (timelineOpen) closeTimeline(Date.now());
        else openTimeline(Date.now());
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

  const dossierRef = useDialog(
    Boolean(selectedProject) && narrow && !contactOpen,
    () => closeFolio({ restoreFocus: false }),
    { restoreFocus: !contactOpen },
  );

  useEffect(() => {
    if (!narrow && selectedProject) folioTitleRef.current?.focus({ preventScroll: true });
  }, [selectedProject?.id, narrow, selectedProject]);

  const noticeText =
    sceneNotice === "context" ? copy.contextLost : `${copy.sceneError} ${copy.sceneErrorHint}`;

  return (
    <div
      className={`atlas${selectedProject ? " has-folio" : ""}${exploreMode ? " is-exploring" : ""}`}
      data-scene-state={sceneState}
      data-view-mode={mode}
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
          <button type="button" onClick={startExplore}>
            {copy.work}
          </button>
          <button type="button" onClick={() => setAboutOpen(true)}>
            {copy.about}
          </button>
          <button type="button" onClick={() => setContactOpen(true)}>
            {copy.contact}
          </button>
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
        <div className="atlas-stage" ref={stageRef}>
          <section
            className={`hero${exploreMode ? " is-exploring" : ""}`}
            aria-labelledby="hero-title"
            inert={selectedProject && !narrow ? true : undefined}
          >
            <h1 id="hero-title">{payload.profile.heroTitle}</h1>
            <p className="hero-deck">{payload.profile.heroAccent}</p>
            <p className="intro">{payload.profile.heroIntro}</p>
            <div className="hero-actions">
              <button
                type="button"
                ref={heroPrimaryRef}
                className="btn-primary"
                onClick={startExplore}
                disabled={mappedProjects.length === 0}
              >
                {copy.explore} <Icon name="arrow" />
              </button>
              {firstProject ? (
                <Link className="btn-text" href={`/${locale}/work/${firstProject.slug}`}>
                  {copy.secondary(firstProject.title)} <Icon name="arrow" />
                </Link>
              ) : null}
            </div>
            {sceneState === "ready" ? <p className="hero-hint">{copy.sceneHint}</p> : null}
            <button type="button" className="explore-exit" onClick={exitExplore}>
              {copy.exploreExit}
            </button>
          </section>

          <div className="plate-scene">
            <BabylonCanvas
              key={sceneAttempt}
              locale={locale}
              samples={payload.ephemeris.samples}
              priorityBodies={priorityBodies}
              labelText={labelText}
              initialEpochMs={renderedAt}
              staticSky={staticSky}
              onController={handleController}
              onSelectBody={selectBody}
              onModeChange={handleSceneModeChange}
              onReady={handleReady}
              onError={handleError}
              onContextLost={handleContextLost}
              onContextRestored={handleContextRestored}
              onFlightSettled={handleFlightSettled}
              onTimelineTick={handleTimelineTick}
            />
            <p className="sky-status">
              <i
                className={`status-dot${payload.ephemeris.status === "live" ? "" : " is-quiet"}`}
                aria-hidden="true"
              />
              {sceneState === "loading"
                ? copy.load
                : timelineOpen
                  ? copy.timelineKepler
                  : payload.ephemeris.status === "live"
                    ? copy.live
                    : copy.approximate}
            </p>
            <div
              className="console"
              aria-label={copy.consoleLabel}
              ref={consoleRef}
              inert={selectedProject && !narrow ? true : undefined}
            >
              {exploreMode ? (
                <button type="button" className="control explore-pill" onClick={exitExplore}>
                  {copy.exploreExitPill}
                </button>
              ) : null}
              {sceneState === "ready" ? (
                <div className="scene-controls">
                  <button
                    type="button"
                    className="control"
                    onClick={() => togglePopover("sound")}
                    aria-expanded={popover === "sound"}
                    aria-controls="sound-popover"
                    aria-label={copy.sound}
                  >
                    <Icon name="volume" />
                  </button>
                  <button
                    type="button"
                    className="control"
                    onClick={() =>
                      timelineOpen ? closeTimeline(Date.now()) : openTimeline(Date.now())
                    }
                    aria-expanded={timelineOpen}
                    aria-controls="timeline-panel"
                    aria-label={copy.timelineTitle}
                  >
                    <Icon name="clock" />
                  </button>
                  <button
                    type="button"
                    className="control"
                    onClick={() => togglePopover("settings")}
                    aria-expanded={popover === "settings"}
                    aria-controls="settings-popover"
                    aria-label={copy.settings}
                  >
                    <Icon name="sliders" />
                  </button>
                </div>
              ) : null}

              {popover === "sound" ? (
                <div
                  className="popover sound-popover"
                  id="sound-popover"
                  role="group"
                  aria-label={copy.sound}
                >
                  {currentTrack ? (
                    <>
                      <div className="transport">
                        <button
                          type="button"
                          className="transport-btn"
                          onClick={() => changeTrack(-1)}
                          aria-label={copy.previousTrack}
                        >
                          <Icon name="prev" />
                        </button>
                        <button
                          type="button"
                          className="transport-btn is-primary"
                          onClick={() => void toggleMusic()}
                          aria-pressed={musicPlaying}
                          aria-label={musicPlaying ? copy.pause : copy.play}
                        >
                          <Icon name={musicPlaying ? "pause" : "play"} />
                        </button>
                        <button
                          type="button"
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
              ) : null}

              {popover === "settings" ? (
                <div
                  className="popover settings-popover"
                  id="settings-popover"
                  role="group"
                  aria-label={copy.settings}
                >
                  <div className="popover-row">
                    <span className="popover-label">{copy.viewMode}</span>
                    <div className="view-switch" role="group" aria-label={copy.viewMode}>
                      <button
                        type="button"
                        aria-pressed={mode === "solar"}
                        onClick={() => setMode("solar")}
                      >
                        {copy.orbit}
                      </button>
                      <button
                        type="button"
                        aria-pressed={mode === "galaxy"}
                        onClick={() => setMode("galaxy")}
                      >
                        {copy.galaxy}
                      </button>
                    </div>
                  </div>
                  <div className="popover-row is-disclosure">
                    <button
                      type="button"
                      className="btn-text popover-disclosure"
                      aria-expanded={settingsLayersOpen}
                      aria-controls="settings-layers"
                      onClick={() => setSettingsLayersOpen((value) => !value)}
                    >
                      {copy.layers}
                    </button>
                    {settingsLayersOpen ? (
                      <div
                        className="console-layers"
                        id="settings-layers"
                        role="group"
                        aria-label={copy.layers}
                      >
                        <button
                          type="button"
                          className="btn-text"
                          aria-pressed={showOrbits}
                          onClick={() =>
                            toggleLayer(showOrbits, setShowOrbits, (visible) =>
                              controllerRef.current?.setOrbits(visible),
                            )
                          }
                        >
                          {copy.orbitLines}
                        </button>
                        <button
                          type="button"
                          className="btn-text"
                          aria-pressed={showLabels}
                          onClick={() =>
                            toggleLayer(showLabels, setShowLabels, (visible) =>
                              controllerRef.current?.setLabels(visible),
                            )
                          }
                        >
                          {copy.labels}
                        </button>
                        <button
                          type="button"
                          className="btn-text"
                          aria-pressed={showAsteroids}
                          onClick={() =>
                            toggleLayer(showAsteroids, setShowAsteroids, (visible) =>
                              controllerRef.current?.setAsteroids(visible),
                            )
                          }
                        >
                          {copy.dust}
                        </button>
                      </div>
                    ) : null}
                  </div>
                  <div className="popover-row">
                    <span className="popover-label">{copy.rotationLabel}</span>
                    <button
                      type="button"
                      className="btn-text"
                      onClick={toggleRotationMode}
                      aria-pressed={rotationMode === "presentation"}
                      aria-label={`${rotationMode === "presentation" ? copy.rotationPresentation : copy.rotationRealtime} — ${rotationMode === "presentation" ? copy.enableRealtime : copy.enablePresentation}`}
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
                  </div>
                  <div className="popover-foot">
                    <button
                      type="button"
                      className="btn-text"
                      onClick={() => {
                        setPopover(null);
                        controllerRef.current?.resetCamera();
                      }}
                    >
                      {copy.reset}
                    </button>
                  </div>
                </div>
              ) : null}

              {timelineOpen ? (
                <section
                  className="timeline-panel"
                  id="timeline-panel"
                  aria-label={copy.timelineTitle}
                >
                  <div className="timeline-head">
                    <span className="timeline-title">
                      <Icon name="clock" /> {copy.timelineTitle}
                    </span>
                    <div className="timeline-head-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={toggleTimelinePlaying}
                        aria-pressed={timelinePlaying}
                        aria-label={timelinePlaying ? copy.timelinePause : copy.timelinePlay}
                      >
                        <Icon name={timelinePlaying ? "pause" : "play"} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => closeTimeline(Date.now())}
                        aria-label={copy.close}
                      >
                        <Icon name="close" />
                      </button>
                    </div>
                  </div>
                  <p className="timeline-hint">{copy.timelineHint}</p>
                  <div className="timeline-date" aria-live="polite">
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
                  {/* The bounds label the scrubber's two ends; the controls sit
                      centred below so "Về hiện tại" never reads as a year. Day
                      + month: both ends share the year shown in the readout. */}
                  <div className="timeline-scale" aria-hidden="true">
                    <span className="timeline-bound">{timelineBoundLabels.min}</span>
                    <span className="timeline-bound">{timelineBoundLabels.max}</span>
                  </div>
                  <div className="timeline-meta">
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
                    <button type="button" className="btn-text" onClick={jumpTimelineToNow}>
                      <Icon name="rewind" /> {copy.timelineNow}
                    </button>
                  </div>
                </section>
              ) : null}
            </div>

            {sceneState !== "ready" && sceneNotice ? (
              <div
                className={`scene-note${sceneState === "error" ? " is-error" : ""}`}
                role={sceneState === "error" ? "alert" : "status"}
              >
                <div className="scene-note-card">
                  <p>{noticeText}</p>
                  {sceneState === "error" ? (
                    <button
                      type="button"
                      className="note-retry"
                      onClick={() => setSceneAttempt((value) => value + 1)}
                    >
                      {copy.retry}
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}

            <div className={`toast${toast ? " is-visible" : ""}`} role="status">
              {toast || "\u00a0"}
            </div>
          </div>

          <nav
            className="sky-index"
            id="projects"
            aria-labelledby="projects-title"
            inert={selectedProject && !narrow ? true : undefined}
          >
            <h2 className="sr-only" id="projects-title">
              {copy.projectsTitle} · {copy.projectsCount(mappedProjects.length)}
            </h2>
            <p className="index-hint">{exploreMode ? copy.exploreNote : copy.indexHint}</p>
            <ul ref={indexListRef}>
              {mappedProjects.map((project) => {
                const active = selectedProject?.id === project.id;
                return (
                  <li key={project.id}>
                    <button
                      type="button"
                      className="sky-item"
                      data-slug={project.slug}
                      data-theme={project.bodyKey}
                      aria-expanded={active}
                      aria-controls={selectedProject ? "project-dossier" : undefined}
                      aria-current={active ? "true" : undefined}
                      onMouseEnter={() => setHoverSlug(project.slug)}
                      onMouseLeave={() => setHoverSlug(null)}
                      onFocus={() => setHoverSlug(project.slug)}
                      onBlur={() => setHoverSlug(null)}
                      onClick={(event) => openProject(project, { trigger: event.currentTarget })}
                    >
                      <i className={`body-dot body-${project.bodyKey}`} aria-hidden="true" />
                      <span className="sky-item-name">{project.title}</span>
                      <span className="sky-item-meta">
                        {project.role} · {project.year}
                      </span>
                      <Icon name="arrow" />
                    </button>
                  </li>
                );
              })}
            </ul>
            {mappedProjects.length === 0 ? (
              <p className="ledger-empty">{copy.emptyProjects}</p>
            ) : null}
          </nav>

          {selectedProject ? (
            <aside
              className={`project-dossier${narrow ? " is-sheet" : ""}${sheetExpanded ? " is-expanded" : ""}`}
              id="project-dossier"
              aria-labelledby="project-title"
              data-theme={selectedProject.bodyKey ?? undefined}
              role={narrow && !contactOpen ? "dialog" : undefined}
              aria-modal={narrow && !contactOpen ? true : undefined}
              tabIndex={narrow ? -1 : undefined}
              ref={narrow ? dossierRef : folioAsideRef}
            >
              <div className="dossier-bar">
                <div className="dossier-nav">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => stepProject(-1)}
                    aria-label={`${copy.previousProject}: ${mappedProjects[(mappedProjects.findIndex((item) => item.id === selectedProject.id) - 1 + mappedProjects.length) % mappedProjects.length]?.title ?? ""}`}
                  >
                    <Icon name="prev" />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => stepProject(1)}
                    aria-label={`${copy.nextProject}: ${mappedProjects[(mappedProjects.findIndex((item) => item.id === selectedProject.id) + 1) % mappedProjects.length]?.title ?? ""}`}
                  >
                    <Icon name="next" />
                  </button>
                </div>
                {narrow ? (
                  <button
                    type="button"
                    className="icon-btn dossier-expand"
                    onClick={() => setSheetExpanded((value) => !value)}
                    aria-expanded={sheetExpanded}
                    aria-label={sheetExpanded ? copy.collapse : copy.expand}
                  >
                    <Icon name="max" />
                  </button>
                ) : null}
                <button
                  type="button"
                  className="icon-btn dossier-close"
                  onClick={() => closeFolio()}
                  aria-label={copy.close}
                >
                  <Icon name="close" />
                </button>
              </div>
              <div className="dossier-scroll">
                <p className="dossier-meta">
                  <i className={`body-mark body-${selectedProject.bodyKey}`} aria-hidden="true" />
                  <span>
                    {selectedProject.category} · {selectedProject.year}
                  </span>
                </p>
                <h2 id="project-title" tabIndex={-1} ref={folioTitleRef}>
                  {selectedProject.title}
                </h2>
                <p className="dossier-description">{selectedProject.description}</p>
                {selectedProject.tags.length ? (
                  <p className="dossier-tags">{selectedProject.tags.join(" · ")}</p>
                ) : null}
                <blockquote className="dossier-highlight">
                  <span className="dossier-mark" aria-hidden="true" />
                  <span className="dossier-highlight-label">{copy.impact}</span>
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
                <div className="dossier-actions">
                  <Link className="btn-primary" href={`/${locale}/work/${selectedProject.slug}`}>
                    {copy.caseStudy} <Icon name="arrow" />
                  </Link>
                  <button type="button" className="btn-text" onClick={() => setContactOpen(true)}>
                    {copy.ask}
                  </button>
                </div>
              </div>
            </aside>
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
        <AboutModal
          locale={locale}
          about={payload.about}
          profile={payload.profile}
          socialLinks={payload.socialLinks}
          onClose={() => setAboutOpen(false)}
        />
      ) : null}
    </div>
  );
}

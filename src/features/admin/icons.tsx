import type { ReactNode } from "react";

export type AdminIconName =
  | "archive"
  | "arrow"
  | "audio"
  | "check"
  | "chevron"
  | "close"
  | "copy"
  | "dashboard"
  | "edit"
  | "external"
  | "file"
  | "image"
  | "inbox"
  | "media"
  | "menu"
  | "music"
  | "plus"
  | "projects"
  | "search"
  | "settings"
  | "skills"
  | "socials"
  | "spam"
  | "trash"
  | "user"
  | "warning";

const paths: Record<AdminIconName, ReactNode> = {
  archive: <path d="M4 7h16v13H4zM3 4h18v3H3zm6 8h6" />,
  arrow: <path d="m9 18 6-6-6-6" />,
  audio: (
    <path d="M9 18V5l10-2v13M9 9l10-2M6 20c1.7 0 3-1 3-2.3S7.7 15.5 6 15.5s-3 1-3 2.2S4.3 20 6 20Zm10-2c1.7 0 3-1 3-2.3s-1.3-2.2-3-2.2-3 1-3 2.2S14.3 18 16 18Z" />
  ),
  check: <path d="m5 12 4 4L19 6" />,
  chevron: <path d="m7 10 5 5 5-5" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  copy: <path d="M9 9h11v11H9zM4 15V4h11" />,
  dashboard: <path d="M4 4h6v6H4zm10 0h6v10h-6zM4 14h6v6H4zm10 4h6v2h-6z" />,
  edit: <path d="m4 16-1 5 5-1L19 9l-4-4L4 16Zm9-9 4 4" />,
  external: <path d="M14 4h6v6M20 4 10 14M19 13v7H4V5h7" />,
  file: <path d="M6 3h8l4 4v14H6zM14 3v5h5" />,
  image: <path d="M4 5h16v14H4zM8 10h.01M4 16l5-5 4 4 2-2 5 5" />,
  inbox: <path d="M4 5h16v14H4zM4 14h5l2 3h2l2-3h5" />,
  media: <path d="M4 5h16v14H4zM9 9l6 3-6 3z" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  music: (
    <path d="M9 18V5l10-2v13M9 9l10-2M6 20c1.7 0 3-1 3-2.3S7.7 15.5 6 15.5s-3 1-3 2.2S4.3 20 6 20Zm10-2c1.7 0 3-1 3-2.3s-1.3-2.2-3-2.2-3 1-3 2.2 1.3 2.3 3 2.3Z" />
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  projects: <path d="M4 5h7v14H4zm9 0h7v6h-7zm0 8h7v6h-7z" />,
  search: <path d="m20 20-4.5-4.5M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z" />,
  settings: (
    <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4" />
  ),
  skills: <path d="m12 3 2.2 5.3L20 9l-4.3 3.8L17 18l-5-2.8L7 18l1.3-5.2L4 9l5.8-.7L12 3Z" />,
  socials: (
    <path d="M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8 8a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM10.5 9.5l3 5" />
  ),
  spam: <path d="m8 3-5 5v8l5 5h8l5-5V8l-5-5H8Zm4 5v5m0 3h.01" />,
  trash: <path d="M4 7h16M9 3h6l1 4M7 7l1 14h8l1-14M10 11v6m4-6v6" />,
  user: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9c.7-4.3 3-6.5 7-6.5s6.3 2.2 7 6.5" />,
  warning: <path d="M12 3 2.5 20h19L12 3Zm0 6v5m0 3h.01" />,
};

export function AdminIcon({ name }: { name: AdminIconName }) {
  return (
    <svg className="admin-icon" viewBox="0 0 24 24" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

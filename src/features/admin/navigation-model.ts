import type { AdminIconName } from "./icons";

export type AdminNavigationItem = {
  href: string;
  icon: AdminIconName;
  label: string;
  mobileLabel: string;
};

export const adminNavigation: readonly AdminNavigationItem[] = [
  { label: "Overview", mobileLabel: "Overview", href: "/admin", icon: "dashboard" },
  { label: "Profile & About", mobileLabel: "Profile", href: "/admin/profile", icon: "user" },
  { label: "Projects", mobileLabel: "Projects", href: "/admin/projects", icon: "projects" },
  { label: "Skills", mobileLabel: "Skills", href: "/admin/capabilities", icon: "skills" },
  { label: "Socials", mobileLabel: "Socials", href: "/admin/socials", icon: "socials" },
  { label: "Music", mobileLabel: "Music", href: "/admin/tracks", icon: "music" },
  { label: "Media", mobileLabel: "Media", href: "/admin/media", icon: "media" },
  { label: "Inbox", mobileLabel: "Inbox", href: "/admin/messages", icon: "inbox" },
] as const;

export function isAdminNavigationActive(pathname: string, href: string) {
  return href === "/admin"
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function adminPageLabel(pathname: string) {
  if (pathname === "/admin/projects/new") return "New project";
  if (/^\/admin\/projects\/[^/]+$/.test(pathname)) return "Project editor";
  return (
    adminNavigation.find((item) => isAdminNavigationActive(pathname, item.href))?.mobileLabel ??
    "CMS"
  );
}

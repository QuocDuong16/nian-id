import Link from "next/link";
import type { HTMLAttributes, ReactNode } from "react";
import { AdminIcon, type AdminIconName } from "./icons";

export function PageHeader({
  title,
  eyebrow,
  breadcrumbs,
  actions,
}: {
  title: string;
  eyebrow?: string;
  breadcrumbs?: Array<{ label: string; href?: string }>;
  actions?: ReactNode;
}) {
  return (
    <header className="admin-page-header">
      <div>
        {breadcrumbs?.length ? (
          <nav className="admin-breadcrumbs" aria-label="Breadcrumb">
            <ol>
              {breadcrumbs.map((item, index) => (
                <li key={`${item.label}-${index}`}>
                  {item.href ? (
                    <Link href={item.href}>{item.label}</Link>
                  ) : (
                    <span>{item.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        ) : eyebrow ? (
          <p className="admin-eyebrow">{eyebrow}</p>
        ) : null}
        <h1>{title}</h1>
      </div>
      {actions ? <div className="admin-page-actions">{actions}</div> : null}
    </header>
  );
}

export function FormSection({
  id,
  title,
  description,
  actions,
  children,
  className = "",
}: {
  id?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`admin-card admin-form-section ${className}`.trim()}>
      <header className="admin-section-header">
        <div>
          <h2>{title}</h2>
          {description ? <p>{description}</p> : null}
        </div>
        {actions ? <div className="admin-section-actions">{actions}</div> : null}
      </header>
      {children}
    </section>
  );
}

const statusPresentation: Record<
  string,
  { label: string; tone: "neutral" | "success" | "warning" | "danger"; icon: AdminIconName }
> = {
  draft: { label: "Draft", tone: "warning", icon: "edit" },
  published: { label: "Published", tone: "success", icon: "check" },
  archived: { label: "Archived", tone: "neutral", icon: "archive" },
  ready: { label: "Ready", tone: "success", icon: "check" },
  pending: { label: "Pending", tone: "warning", icon: "warning" },
  deleted: { label: "Deleted", tone: "neutral", icon: "trash" },
  new: { label: "Unread", tone: "warning", icon: "inbox" },
  read: { label: "Read", tone: "success", icon: "check" },
  replied: { label: "Replied", tone: "success", icon: "arrow" },
  spam: { label: "Spam", tone: "danger", icon: "spam" },
  visible: { label: "Published", tone: "success", icon: "check" },
  hidden: { label: "Hidden", tone: "neutral", icon: "archive" },
  featured: { label: "Featured", tone: "warning", icon: "skills" },
  image: { label: "Image", tone: "neutral", icon: "image" },
  audio: { label: "Audio", tone: "neutral", icon: "audio" },
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const presentation = statusPresentation[status] ?? {
    label: status,
    tone: "neutral" as const,
    icon: "file" as const,
  };
  return (
    <span className={`admin-status admin-status--${presentation.tone}`}>
      <AdminIcon name={presentation.icon} />
      {label ?? presentation.label}
    </span>
  );
}

export function EmptyState({
  icon = "file",
  title,
  description,
  action,
}: {
  icon?: AdminIconName;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="admin-empty-state">
      <span className="admin-empty-icon">
        <AdminIcon name={icon} />
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function CountLabel({
  filtered,
  total,
  noun,
}: {
  filtered: number;
  total: number;
  noun: string;
}) {
  return (
    <p className="admin-count" aria-live="polite">
      <strong>{filtered}</strong> {noun}
      {filtered !== total ? <span> of {total} total</span> : null}
    </p>
  );
}

export function AdminLinkButton({
  href,
  icon,
  children,
  variant = "secondary",
  newTab = false,
  className = "",
}: {
  href: string;
  icon?: AdminIconName;
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  newTab?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`admin-button admin-button--${variant} ${className}`.trim()}
      {...(newTab ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      {icon ? <AdminIcon name={icon} /> : null}
      {children}
    </Link>
  );
}

export function AdminCard({ className = "", ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={`admin-card ${className}`.trim()} {...props} />;
}

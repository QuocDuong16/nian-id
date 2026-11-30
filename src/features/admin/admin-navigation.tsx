"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "./action-form";
import { AdminIcon } from "./icons";
import { adminNavigation, adminPageLabel, isAdminNavigationActive } from "./navigation-model";

export function AdminNavigation({
  userLabel,
  signOutAction,
}: {
  userLabel: string;
  signOutAction: (formData: FormData) => Promise<void>;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !sidebarRef.current) return;
      const focusable = Array.from(
        sidebarRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      const first = focusable[0];
      const last = focusable.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function closeMenu() {
    setOpen(false);
    menuButtonRef.current?.focus();
  }

  return (
    <>
      <header className="admin-mobile-bar">
        <div className="admin-mobile-ident">
          <Link className="admin-brand" href="/admin">
            <span className="admin-brand-wordmark">Nian</span>
            <span className="admin-brand-dot" aria-hidden="true" />
            <span className="admin-brand-tag">CMS</span>
          </Link>
          <span className="admin-mobile-page-label">{adminPageLabel(pathname)}</span>
        </div>
        <Button
          ref={menuButtonRef}
          type="button"
          variant="ghost"
          icon="menu"
          aria-label="Open admin menu"
          aria-expanded={open}
          aria-controls="admin-sidebar"
          onClick={() => setOpen(true)}
        />
      </header>
      {open ? (
        <button className="admin-nav-backdrop" aria-label="Close menu" onClick={closeMenu} />
      ) : null}
      <aside
        ref={sidebarRef}
        className={`admin-sidebar${open ? " is-open" : ""}`}
        id="admin-sidebar"
      >
        <div className="admin-sidebar-head">
          <Link className="admin-brand" href="/admin">
            <span className="admin-brand-wordmark">Nian</span>
            <span className="admin-brand-dot" aria-hidden="true" />
            <span className="admin-brand-tag">CMS</span>
          </Link>
          <Button
            ref={closeButtonRef}
            className="admin-sidebar-close"
            type="button"
            variant="ghost"
            icon="close"
            aria-label="Close admin menu"
            onClick={closeMenu}
          />
        </div>
        <nav aria-label="Admin navigation">
          {adminNavigation.map((item) => {
            const active = isAdminNavigationActive(pathname, item.href);
            return (
              <Link
                href={item.href}
                key={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                <AdminIcon name={item.icon} />
                <span>{item.label}</span>
                {active ? <i aria-hidden="true" /> : null}
              </Link>
            );
          })}
        </nav>
        <div className="admin-sidebar-footer">
          <a href="/vi" target="_blank" rel="noreferrer">
            <AdminIcon name="external" />
            Open portfolio
          </a>
          <div className="admin-user-card">
            <span className="admin-user-avatar" aria-hidden="true">
              <AdminIcon name="user" />
            </span>
            <div>
              <strong>Signed in</strong>
              <span title={userLabel}>{userLabel}</span>
            </div>
          </div>
          <form action={signOutAction}>
            <SignOutButton />
          </form>
        </div>
      </aside>
    </>
  );
}

function SignOutButton() {
  const { pending } = useFormStatus();
  return (
    <button className="admin-signout" disabled={pending}>
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}

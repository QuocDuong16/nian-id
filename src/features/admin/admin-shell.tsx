"use client";

import { useRouter } from "next/navigation";
import type { MouseEvent as ReactMouseEvent, ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AdminDirtyContext, Button } from "./action-form";
import { AdminNavigation } from "./admin-navigation";
import { AdminIcon } from "./icons";

export function AdminShell({
  children,
  userLabel,
  signOutAction,
}: {
  children: ReactNode;
  userLabel: string;
  signOutAction: (formData: FormData) => Promise<void>;
}) {
  const router = useRouter();
  const [dirtyForms, setDirtyForms] = useState<Set<string>>(() => new Set());
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const hasUnsavedChanges = dirtyForms.size > 0;

  const setDirty = useCallback((id: string, dirty: boolean) => {
    setDirtyForms((current) => {
      if ((dirty && current.has(id)) || (!dirty && !current.has(id))) return current;
      const next = new Set(current);
      if (dirty) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const registry = useMemo(() => ({ setDirty }), [setDirty]);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (pendingHref && dialog && !dialog.open) dialog.showModal();
  }, [pendingHref]);

  function captureNavigation(event: ReactMouseEvent<HTMLDivElement>) {
    if (!hasUnsavedChanges || event.defaultPrevented) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const anchor = target.closest("a[href]");
    if (!(anchor instanceof HTMLAnchorElement)) return;
    if (anchor.target === "_blank" || anchor.dataset.ignoreDirty === "true") return;
    const url = new URL(anchor.href, window.location.href);
    if (url.origin !== window.location.origin || url.href === window.location.href) return;
    if (url.pathname === window.location.pathname && url.search === window.location.search) return;
    event.preventDefault();
    setPendingHref(`${url.pathname}${url.search}${url.hash}`);
  }

  function closeDialog() {
    dialogRef.current?.close();
    setPendingHref(null);
  }

  function discardAndNavigate() {
    const href = pendingHref;
    setDirtyForms(new Set());
    closeDialog();
    if (href) router.push(href);
  }

  return (
    <AdminDirtyContext.Provider value={registry}>
      <div className="admin-shell" onClickCapture={captureNavigation}>
        <AdminNavigation userLabel={userLabel} signOutAction={signOutAction} />
        <main className="admin-main" id="main-content" tabIndex={-1}>
          {children}
        </main>
      </div>
      <dialog
        ref={dialogRef}
        className="admin-dialog"
        aria-labelledby="unsaved-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          closeDialog();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDialog();
        }}
      >
        <div className="admin-dialog-panel">
          <header>
            <span className="admin-dialog-icon">
              <AdminIcon name="warning" />
            </span>
            <div>
              <h2 id="unsaved-dialog-title">Leave with unsaved changes?</h2>
              <p>Your latest edits have not been saved and will be lost.</p>
            </div>
          </header>
          <footer>
            <Button type="button" variant="secondary" onClick={closeDialog}>
              Keep editing
            </Button>
            <Button type="button" variant="danger" onClick={discardAndNavigate}>
              Discard and leave
            </Button>
          </footer>
        </div>
      </dialog>
    </AdminDirtyContext.Provider>
  );
}

"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

const useSafeLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "textarea:not([disabled])",
  "select:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

let scrollLockCount = 0;
let scrollLockOverflow = "";

function lockScroll() {
  if (scrollLockCount === 0) {
    scrollLockOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  scrollLockCount += 1;
}

function unlockScroll() {
  scrollLockCount = Math.max(0, scrollLockCount - 1);
  if (scrollLockCount === 0) document.body.style.overflow = scrollLockOverflow;
}

/**
 * Modal behaviour shared by the public sheets: focus moves into the panel,
 * Tab stays inside, Escape closes, the page behind cannot scroll, and focus
 * returns to whatever opened the sheet.
 *
 * The opener is held for the whole dialogue session, not re-captured when a
 * sheet resumes after being suspended by another sheet. Without that, a mobile
 * dossier that opened contact would adopt the contact button inside itself as
 * its opener and restore focus to a removed node when it finally closes.
 *
 * `restoreFocus` can be set to false when a sheet is being suspended by
 * another sheet (the mobile dossier opening the contact sheet); the sheet on
 * top owns focus restoration in that case.
 */
export function useDialog(
  open: boolean,
  onClose: () => void,
  options: { restoreFocus?: boolean } = {},
) {
  const panelRef = useRef<HTMLElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const restoreFocusRef = useRef(options.restoreFocus ?? true);

  useSafeLayoutEffect(() => {
    onCloseRef.current = onClose;
    restoreFocusRef.current = options.restoreFocus ?? true;
  });

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (!panel) return;

    if (!openerRef.current) {
      openerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    const focusable = () =>
      Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (element) => element.offsetParent !== null || element === document.activeElement,
      );

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === panel)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const onFocusIn = (event: FocusEvent) => {
      if (event.target instanceof Node && !panel.contains(event.target)) panel.focus();
    };

    lockScroll();
    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("focusin", onFocusIn);
    const active = document.activeElement;
    if (!(active instanceof Node) || !panel.contains(active)) panel.focus();

    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("focusin", onFocusIn);
      unlockScroll();
      if (restoreFocusRef.current) {
        const opener = openerRef.current;
        openerRef.current = null;
        if (opener?.isConnected) opener.focus();
      }
    };
  }, [open]);

  return panelRef;
}

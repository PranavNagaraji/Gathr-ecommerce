"use client";
import { useEffect, useRef } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Locks stacked across modals so nested dialogs don't unlock the body early.
let lockCount = 0;
let savedOverflow = "";

/**
 * Accessibility behaviour shared by every modal:
 * - Escape calls onClose (when provided)
 * - body scroll is locked while open
 * - focus moves into the dialog on open, is kept inside with Tab, and returns
 *   to the previously focused element on close
 *
 * Usage: const panelRef = useModalA11y(open, onClose);  <div ref={panelRef} role="dialog" aria-modal="true">
 */
export default function useModalA11y(open, onClose, { lockScroll = true, autoFocus = true } = {}) {
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const previouslyFocused = document.activeElement;

    if (lockScroll) {
      if (lockCount === 0) {
        savedOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
      }
      lockCount += 1;
    }

    const focusTimer = autoFocus
      ? setTimeout(() => {
          const panel = panelRef.current;
          if (!panel || panel.contains(document.activeElement)) return;
          const first = panel.querySelector("[data-autofocus]") || panel.querySelector(FOCUSABLE);
          (first || panel).focus?.();
        }, 30)
      : null;

    const onKey = (e) => {
      if (e.key === "Escape" && onCloseRef.current) {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const nodes = Array.from(panelRef.current.querySelectorAll(FOCUSABLE)).filter(
          (n) => n.offsetParent !== null || n === document.activeElement
        );
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
      if (focusTimer) clearTimeout(focusTimer);
      if (lockScroll) {
        lockCount = Math.max(0, lockCount - 1);
        if (lockCount === 0) document.body.style.overflow = savedOverflow;
      }
      if (previouslyFocused && typeof previouslyFocused.focus === "function") {
        previouslyFocused.focus();
      }
    };
  }, [open, lockScroll, autoFocus]);

  return panelRef;
}

"use client";
import React from "react";
import { createPortal } from "react-dom";
import { ShoppingCart, Trash2 } from "lucide-react";
import useModalA11y from "@/components/ui/useModalA11y";

/**
 * "Different shop" cart conflict dialog shared by the shop, item and wishlist pages.
 * Purely presentational: the caller keeps the open state and the handlers.
 */
export default function ShopConflictModal({ open, busy = false, onConfirm, onCancel }) {
  const panelRef = useModalA11y(open, busy ? undefined : onCancel);
  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="modal-backdrop flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget && !busy) onCancel?.(); }}
    >
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="shop-conflict-title"
        aria-describedby="shop-conflict-desc"
        tabIndex={-1}
        className="modal-panel w-[90vw] max-w-[420px] p-6 sm:p-8 flex flex-col gap-5"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--destructive-soft)] text-[var(--destructive-soft-foreground)]">
            <ShoppingCart className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="shop-conflict-title" className="text-lg font-semibold">Different Shop Detected</h2>
            <p className="text-xs text-[var(--muted-foreground)] mt-0.5">Your cart has items from another shop.</p>
          </div>
        </div>
        <p id="shop-conflict-desc" className="text-sm leading-relaxed text-[var(--muted-foreground)]">
          You can only order from one shop at a time. Clear your cart and add this item, or keep your current cart.
        </p>
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            aria-busy={busy || undefined}
            className="btn btn-lg btn-destructive btn-block"
          >
            {busy ? <span className="spinner" aria-hidden="true" /> : <Trash2 className="h-4 w-4" aria-hidden="true" />}
            {busy ? "Clearing…" : "Clear Cart & Add"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="btn btn-lg btn-outline btn-block"
          >
            Keep Cart
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

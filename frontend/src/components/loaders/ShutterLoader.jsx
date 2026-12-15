"use client";
import React from "react";
import { motion } from "framer-motion";
import { EASE } from "@/components/motion/tokens";

/**
 * Route-change indicator: a thin 2px progress bar pinned to the top of the
 * viewport. Replaces the old full-screen spinner so navigation never hides the page.
 * `panelCount` is still accepted for compatibility but no longer used.
 */
// eslint-disable-next-line no-unused-vars
export default function ShutterLoader({ open = true, panelCount, durationMs = 420 }) {
  if (!open) return null;
  return (
    <motion.div
      role="progressbar"
      aria-label="Loading page"
      aria-busy="true"
      className="pointer-events-none fixed inset-x-0 top-0 h-0.5 z-(--z-progress)"
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.12, ease: EASE.exit } }}
    >
      <motion.div
        className="h-full origin-left bg-[var(--primary)]"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 0.85 }}
        transition={{ duration: durationMs / 1000, ease: EASE.enter }}
      />
    </motion.div>
  );
}

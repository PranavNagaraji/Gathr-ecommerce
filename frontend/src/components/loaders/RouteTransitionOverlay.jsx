"use client";
import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import ShutterLoader from "@/components/loaders/ShutterLoader";

export default function RouteTransitionOverlay({
  panelCount = 5,
  minShowMs = 420,
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [reduced, setReduced] = useState(false);
  const first = useRef(true);
  const timer = useRef(null);

  // Read prefers-reduced-motion after mount so server and first client render match.
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e) => setReduced(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced) return;

    // Show the progress bar briefly on route change
    setOpen(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(false), minShowMs);

    return () => clearTimeout(timer.current);
  }, [pathname, reduced, minShowMs]);

  return (
    <AnimatePresence>{open && <ShutterLoader open panelCount={panelCount} durationMs={minShowMs} />}</AnimatePresence>
  );
}

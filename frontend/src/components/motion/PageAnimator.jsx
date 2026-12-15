"use client";
import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { EASE } from "@/components/motion/tokens";

export default function PageAnimator({ children }) {
  const pathname = usePathname();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.main
        key={pathname}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0, transition: { duration: 0.18, ease: EASE.enter } }}
        exit={{ opacity: 0, y: -4, transition: { duration: 0.12, ease: EASE.exit } }}
        style={{ minHeight: "100dvh" }}
      >
        {children}
      </motion.main>
    </AnimatePresence>
  );
}

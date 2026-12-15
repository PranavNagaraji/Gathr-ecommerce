"use client";
import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { EASE, DUR } from "@/components/motion/tokens";

function motionTag(as) {
  return (typeof as === "string" && motion[as]) || motion.div;
}

export function FadeIn({ as = "div", children, delay = 0, duration = DUR.base, y = 0, once = true, ...rest }) {
  const Tag = motionTag(as);
  return (
    <Tag
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once }}
      exit={{ opacity: 0, y }}
      transition={{ duration, delay, ease: EASE.enter }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function SlideUp({ children, delay = 0, duration = DUR.moderate, y = 8, ...rest }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y }}
      transition={{ duration, delay, ease: EASE.enter }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function ScaleIn({ children, delay = 0, duration = DUR.base, from = 0.98, ...rest }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: from }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: from }}
      transition={{ duration, delay, ease: EASE.enter }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export { AnimatePresence };

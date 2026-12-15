// Motion tokens shared by Framer Motion and GSAP. Mirrors the --dur-* and
// --ease-* values in app/globals.css.

export const EASE = {
  standard: [0.2, 0, 0, 1],
  enter: [0.05, 0.7, 0.1, 1],
  exit: [0.3, 0, 0.8, 0.15],
};

// Seconds, for Framer Motion.
export const DUR = {
  instant: 0.1,
  fast: 0.15,
  base: 0.2,
  moderate: 0.26,
  slow: 0.32,
};

// Springs tuned to stay under ~2% overshoot.
export const SPRING = {
  snappy: { type: "spring", stiffness: 520, damping: 40, mass: 0.9 },
  soft: { type: "spring", stiffness: 300, damping: 34 },
};

// Common presets.
export const fadeUp = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: DUR.moderate, ease: EASE.enter } },
};

export const modalPanel = {
  initial: { opacity: 0, scale: 0.98, y: 8 },
  animate: { opacity: 1, scale: 1, y: 0, transition: { duration: DUR.moderate, ease: EASE.enter } },
  exit: { opacity: 0, scale: 0.98, y: 8, transition: { duration: 0.18, ease: EASE.exit } },
};

export const menuPanel = {
  initial: { opacity: 0, scale: 0.98, y: 4 },
  animate: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.18, ease: EASE.enter } },
  exit: { opacity: 0, scale: 0.98, y: 4, transition: { duration: 0.12, ease: EASE.exit } },
};

// Stagger capped so lists never take longer than ~300ms to settle.
export const STAGGER = 0.03;

export function prefersReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

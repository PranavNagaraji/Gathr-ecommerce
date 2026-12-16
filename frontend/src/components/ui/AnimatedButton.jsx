"use client";
import React from "react";
import { motion } from "framer-motion";
import { SPRING } from "@/components/motion/tokens";

export default function AnimatedButton({
  as = "button",
  href,
  onClick,
  children,
  className = "",
  size = "md",
  rounded = "full",
  variant = "black", // default kept for compatibility (renders as the "ink" style)
  disabled = false,
  type = "button",
  ariaLabel,
  bgColor,
  textColor,
}) {
  const Comp = as === "a" ? "a" : "button";

  const sizes = size === "sm" ? "btn-sm" : size === "lg" ? "btn-lg" : "px-5";

  const rounding = rounded === "full" ? "rounded-full" : "rounded-[var(--radius-md)]";

  // Variant names are unchanged; they map onto the shared .btn styles in globals.css.
  const variants = {
    primary: "btn-primary",
    outline: "btn-outline",
    muted: "btn-secondary",
    black: "btn-ink", // ink: foreground on background, flips with the theme
    white: "btn-outline", // surface: card background with a control border
    destructive: "btn-destructive-soft", // soft red for delete-style actions
  };

  const base = `btn ${sizes} ${rounding} ${variants[variant] || variants.black} ${className}`;

  const customStyles = {
    backgroundColor: bgColor,
    color: textColor,
  };

  return (
    <motion.div
      whileHover={disabled ? undefined : { y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      transition={SPRING.snappy}
      className="inline-block"
    >
      <Comp
        href={href}
        onClick={onClick}
        className={base}
        disabled={disabled}
        aria-disabled={disabled || undefined}
        type={as === "button" ? type : undefined}
        aria-label={ariaLabel}
        style={customStyles}
      >
        {children}
      </Comp>
    </motion.div>
  );
}

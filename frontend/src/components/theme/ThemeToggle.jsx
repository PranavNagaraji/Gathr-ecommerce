"use client";
import React from "react";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/components/theme/ThemeProvider";

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const effective = theme === "dark" ? "dark" : "light";

  const cycle = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  const label = effective === "dark" ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      type="button"
      suppressHydrationWarning={true}
      onClick={cycle}
      aria-label={label}
      aria-pressed={effective === "dark"}
      title={label}
      className="icon-btn border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)]"
    >
      {effective === "dark" ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
      <span className="sr-only">{label}</span>
    </button>
  );
}

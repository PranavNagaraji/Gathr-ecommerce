// Gathr brandmark — Concept 14 "Nautilus Spiral G": G1-tangent circular arcs that shrink into the bowl of a G.
// Default colours follow the theme (ink + primary, which switch for dark mode).
// `inverse` is for dark surfaces that stay dark in both themes (footer, image panels).

const OUTER = "M 162.74 62.66 A 74 74 0 1 0 202 128";
const INNER = "M 202 128 A 38 38 0 0 0 126 128 A 18 18 0 0 0 144 146";

export default function BrandMark({ className = "h-7 w-7", inverse = false, title }) {
  const outer = inverse ? "#F2ECE3" : "var(--foreground)";
  const inner = inverse ? "#5DB1C9" : "var(--primary)";

  return (
    <svg
      viewBox="28 28 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden={!title}
      role={title ? "img" : undefined}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      {/* Outer arc first, so the inner arc's round cap covers the join at (202, 128) */}
      <path d={OUTER} stroke={outer} strokeWidth="23" strokeLinecap="round" />
      <path d={INNER} stroke={inner} strokeWidth="23" strokeLinecap="round" />
    </svg>
  );
}

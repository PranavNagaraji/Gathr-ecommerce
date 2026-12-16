// Hex mirror of the "Haat" CSS tokens in app/globals.css.
// For libraries that can't read CSS variables: Ant Design's colour algorithm,
// Razorpay's checkout theme, Leaflet polylines, canvas charts and Clerk.
// Keep in sync with globals.css.

export const lightTokens = {
  background: "#FAF7F2",
  card: "#FFFDF9",
  popover: "#FFFFFF",
  foreground: "#1E1A16",
  muted: "#F1EBE1",
  mutedForeground: "#675D52",
  primary: "#1F6F87",
  primaryHover: "#185A6E",
  primaryForeground: "#FFFFFF",
  secondary: "#E4EFF2",
  secondaryForeground: "#164E5F",
  accent: "#EEE6D8",
  border: "#E2D9CA",
  input: "#8E8373",
  disabledForeground: "#A39889",
  success: "#1F7A4A",
  successForeground: "#FFFFFF",
  successSoft: "#E3F1E8",
  successSoftForeground: "#155C37",
  warning: "#E3A13A",
  warningForeground: "#2B1A02",
  warningSoft: "#FBEFD9",
  warningSoftForeground: "#7A4806",
  destructive: "#B4291F",
  destructiveHover: "#9E1E16",
  destructiveForeground: "#FFFFFF",
  destructiveSoft: "#FBE8E5",
  destructiveSoftForeground: "#8E1F17",
  info: "#2D5E8E",
  infoForeground: "#FFFFFF",
  infoSoft: "#E5EDF6",
  infoSoftForeground: "#22496F",
  highlight: "#B97A0E",
  highlightSoft: "#FCF1DA",
  surfaceInverse: "#1E1A16",
  surfaceInverseForeground: "#F2ECE3",
  surfaceInverseMuted: "#B9AE9F",
  chart: ["#1F6F87", "#B97A0E", "#2F8A55", "#B5532F", "#5B6FA8"],
};

export const darkTokens = {
  background: "#13110E",
  card: "#1B1814",
  popover: "#221E19",
  foreground: "#F2ECE3",
  muted: "#29241E",
  mutedForeground: "#AA9F91",
  primary: "#5DB1C9",
  primaryHover: "#7DC3D7",
  primaryForeground: "#06222C",
  secondary: "#1B2A2F",
  secondaryForeground: "#A9DBE8",
  accent: "#2B2620",
  border: "#37302A",
  input: "#7A6F62",
  disabledForeground: "#6E655A",
  success: "#4FB77D",
  successForeground: "#04200F",
  successSoft: "#16281D",
  successSoftForeground: "#90D8AE",
  warning: "#E8AC45",
  warningForeground: "#231500",
  warningSoft: "#2D2414",
  warningSoftForeground: "#F1C97E",
  destructive: "#EE6A5E",
  destructiveHover: "#FD8073",
  destructiveForeground: "#2A0603",
  destructiveSoft: "#341715",
  destructiveSoftForeground: "#F5A79F",
  info: "#76A7DA",
  infoForeground: "#06182B",
  infoSoft: "#162230",
  infoSoftForeground: "#AECBEA",
  highlight: "#F0B943",
  highlightSoft: "#2E2615",
  surfaceInverse: "#0C0B09",
  surfaceInverseForeground: "#F2ECE3",
  surfaceInverseMuted: "#AA9F91",
  chart: ["#5DB1C9", "#F0B943", "#5FC08A", "#E08A62", "#9AAEE0"],
};

export function getTokens(theme) {
  return theme === "dark" ? darkTokens : lightTokens;
}

// Razorpay's checkout modal is always light, so it always uses the light brand colour.
export const RAZORPAY_THEME_COLOR = lightTokens.primary;

// Read a CSS custom property at runtime (canvas, Leaflet). Falls back to the hex mirror.
export function readCssVar(name, fallback) {
  if (typeof window === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

// Current route-line colour for Leaflet polylines, following the active theme.
export function getRouteColor() {
  if (typeof document === "undefined") return lightTokens.primary;
  return document.documentElement.classList.contains("dark") ? darkTokens.primary : lightTokens.primary;
}

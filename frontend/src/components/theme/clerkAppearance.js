import { getTokens } from "@/components/theme/tokens";

// Shared Clerk <UserProfile /> appearance for every profile page.
// colorPrimary uses hex (Clerk's recommendation) and follows the theme;
// surfaces use CSS variables so they switch with the .dark class.
export function getClerkAppearance(theme = "light") {
  const t = getTokens(theme);
  return {
    variables: {
      colorPrimary: t.primary,
      colorText: "var(--foreground)",
      colorTextSecondary: "var(--muted-foreground)",
      colorBackground: "var(--card)",
      colorInputBackground: "var(--card)",
      colorInputText: "var(--foreground)",
      colorDanger: t.destructive,
      colorSuccess: t.success,
      colorWarning: t.warning,
      borderRadius: "0.625rem",
      fontFamily: "var(--font-instrument), var(--font-noto-deva), var(--font-noto-telu), var(--font-noto-taml), ui-sans-serif, system-ui, sans-serif",
    },
    elements: {
      rootBox: "w-full max-w-full min-w-0",
      // Clerk caps the card at 100vw - 2rem, which ignores page padding and overflows narrow screens
      cardBox: "w-full max-w-full! min-w-0",
      card: "w-full max-w-none bg-[var(--card)] text-[var(--card-foreground)] border border-[var(--border)] shadow-[var(--elev-1)] rounded-xl",
      navbar: "bg-[var(--card)] flex flex-wrap justify-between items-center",
      headerTitle: "text-[var(--foreground)] text-lg sm:text-xl font-semibold",
      headerSubtitle: "text-[var(--muted-foreground)]",
      profileSection: "bg-[var(--card)] w-full",
      formButtonPrimary: "btn btn-primary",
      input: "input w-full",
      formFieldInput: "input w-full",
    },
  };
}

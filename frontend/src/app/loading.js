/**
 * Route-level loading UI (app/loading.js).
 * Calm, token-driven screen: uses the theme variables, so it follows the
 * .dark class set by ThemeProvider. CSS-only — no JS animation library needed.
 */
export default function Loading() {
  return (
    <div
      className="fixed inset-0 z-(--z-progress) flex items-center justify-center bg-[var(--background)] text-[var(--foreground)]"
      role="status"
      aria-live="polite"
    >
      <style>{`
        @keyframes gathr-loading-slide { from { transform: translateX(-100%); } to { transform: translateX(250%); } }
        .gathr-loading-bar { animation: gathr-loading-slide 1.4s linear infinite; }
        @keyframes gathr-loading-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        .gathr-loading-content { animation: gathr-loading-in 260ms cubic-bezier(0.05, 0.7, 0.1, 1) both; }
      `}</style>
      <div className="gathr-loading-content flex flex-col items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="" width={48} height={48} className="h-12 w-12 object-contain" />
        <p className="font-display text-3xl font-semibold tracking-tight lowercase">gathr</p>
        <p className="text-sm text-[var(--muted-foreground)]">Gathering your finds…</p>
        <div className="relative h-0.5 w-40 overflow-hidden rounded-full bg-[var(--muted)]" aria-hidden="true">
          <div className="gathr-loading-bar absolute inset-y-0 left-0 w-2/5 rounded-full bg-[var(--primary)]" />
        </div>
      </div>
    </div>
  );
}

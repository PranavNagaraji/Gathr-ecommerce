"use client";

import { AuthenticateWithRedirectCallback } from "@clerk/nextjs";

/**
 * SSO Callback page.
 * Clerk redirects back to this URL after a successful OAuth handshake.
 * AuthenticateWithRedirectCallback finalises the session and then
 * redirects the user to the `redirectUrlComplete` set in authenticateWithRedirect.
 */
export default function SSOCallbackPage() {
  return (
    <div className="min-h-screen bg-[var(--background)] flex flex-col items-center justify-center gap-4" role="status" aria-live="polite">
      <span className="spinner spinner-lg text-[var(--primary)]" aria-hidden="true" />
      <p className="text-sm font-medium text-[var(--muted-foreground)]">Signing you in…</p>
      <AuthenticateWithRedirectCallback />
    </div>
  );
}

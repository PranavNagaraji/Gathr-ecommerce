'use client'
import { ShieldOff, LogOut } from 'lucide-react';
import { useClerk, useUser } from '@clerk/nextjs';
import Link from 'next/link';

// Shown to accounts the admin has blocked (Clerk publicMetadata.blocked); middleware sends them here.
export default function BlockedPage() {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const reason = user?.publicMetadata?.block_reason;

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--background)] px-4 py-10">
      <div className="w-full max-w-md mx-auto">
        <div className="card rounded-2xl shadow-md p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--destructive-soft)]">
            <ShieldOff className="h-7 w-7 text-[var(--destructive-soft-foreground)]" aria-hidden="true" />
          </div>

          <h1 className="font-display text-[1.75rem] leading-tight font-semibold text-[var(--foreground)] mb-2">
            Account blocked
          </h1>

          <p className="text-[var(--muted-foreground)] mb-6">
            Your Gathr account has been blocked by the admin, so you can&apos;t use the app right now.
          </p>

          {reason ? (
            <div className="bg-[var(--destructive-soft)] rounded-[var(--radius-md)] p-4 mb-6 text-left">
              <h2 className="font-semibold text-[var(--destructive-soft-foreground)] mb-1.5">Reason</h2>
              <p className="text-[var(--destructive-soft-foreground)] text-sm whitespace-pre-wrap">{String(reason)}</p>
            </div>
          ) : null}

          {isLoaded && user ? (
            <button onClick={() => signOut({ redirectUrl: '/' })} className="btn btn-lg btn-outline btn-block">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          ) : (
            <Link href="/" className="btn btn-lg btn-outline btn-block">Go to home</Link>
          )}

          <p className="mt-6 text-sm text-[var(--muted-foreground)]">
            If you think this is a mistake, contact the Gathr team.
          </p>
        </div>
      </div>
    </div>
  );
}

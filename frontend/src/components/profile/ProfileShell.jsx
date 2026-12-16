"use client";

import { useUser } from "@clerk/nextjs";
import { ShoppingBag, Store, Bike, User } from "lucide-react";

const ROLE_ICONS = { customer: ShoppingBag, merchant: Store, carrier: Bike };

export default function ProfileShell({ title = "Profile", appearance = {}, children, childrenAfterClerk = true }) {
  const { user } = useUser();
  const role = user?.publicMetadata?.role || "user";
  const name = user?.fullName || user?.username || user?.primaryEmailAddress?.emailAddress || "User";
  const avatar = user?.imageUrl;
  const RoleIcon = ROLE_ICONS[role] || User;

  return (
    <div className="min-h-screen w-full px-4 sm:px-6 py-10 flex items-start justify-center bg-[var(--background)] text-[var(--foreground)]">
      <div className="w-full max-w-5xl">
        <div className="card mb-6 flex items-center gap-4 p-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {avatar && <img src={avatar} alt="Avatar" referrerPolicy="no-referrer" className="w-16 h-16 rounded-full object-cover ring-2 ring-[var(--background)] shadow-sm" />}
          <div className="flex flex-col min-w-0">
            <div className="font-display text-2xl font-semibold tracking-tight truncate">{name}</div>
            <div className="badge badge-secondary mt-1.5 w-max uppercase tracking-[0.08em] font-semibold">
              <RoleIcon aria-hidden="true" />
              {String(role)}
            </div>
          </div>
        </div>

        {children && !childrenAfterClerk ? children : null}

        {/* The caller should render Clerk's UserProfile within children or page if needed */}
        {children && childrenAfterClerk ? children : null}
      </div>
    </div>
  );
}

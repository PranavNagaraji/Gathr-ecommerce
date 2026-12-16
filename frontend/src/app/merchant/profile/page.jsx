"use client";

import { UserProfile } from "@clerk/nextjs";
import ProfileShell from "@/components/profile/ProfileShell";
import AddressManager from "@/components/profile/AddressManager";
import { useTheme } from "@/components/theme/ThemeProvider";
import { getClerkAppearance } from "@/components/theme/clerkAppearance";

function DotIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="currentColor" className="h-3 w-3">
      <path d="M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512z" />
    </svg>
  );
}

export default function MerchantProfilePage() {
  const { theme } = useTheme();
  return (
    <ProfileShell>
      <div className="flex flex-col items-stretch w-full">
        <UserProfile
          appearance={getClerkAppearance(theme)}
          routing="hash"
        >
          <UserProfile.Page label="Addresses" labelIcon={<DotIcon />} url="addresses">
            <AddressManager />
          </UserProfile.Page>
        </UserProfile>
      </div>
    </ProfileShell>
  );
}

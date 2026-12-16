"use client";
import { useAuth,useUser } from "@clerk/nextjs";
import Hero from "@/components/Hero";
import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";

export default function Home() {
  const { getToken } = useAuth();
  const {user} = useUser();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Only run the effect if the user object is loaded and exists
    if (user) {
      const fetchToken = async () => {
        try {
          const token = await getToken({ template: "long-token" });
          console.log("user_id", user.id);
          console.log(token);
        } catch (e) {
          console.error("Error fetching token:", e);
        }
      };
      fetchToken();
    }
  }, [user, getToken]);
  
  // Page fade is handled by PageAnimator; the Footer comes from ConditionalLayout.
  return <Hero />;
}

// app/sign-in/page.tsx
"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image"; // Using next/image is better
import { useSignIn } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import BrandMark from "@/components/ui/BrandMark";

export default function CustomSignInPage() {
  const { isLoaded, signIn, setActive } = useSignIn();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [redirectingToSignUp, setRedirectingToSignUp] = useState(false);
  const router = useRouter();

  if (!isLoaded) {
    return null; // Or a loading spinner
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(""); // Clear previous errors

    try {
      const result = await signIn.create({
        identifier: email,
        password,
      });

      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        // Use window.location so the server middleware re-evaluates the session
        window.location.href = "/";
      } else if (result.status === "needs_second_factor") {
        setError("Two-factor authentication required. Please check your authenticator app.");
      } else {
        console.log("Sign-in incomplete:", result);
        setError("Sign-in could not be completed. Please try again.");
      }
    } catch (err) {
      console.error("Full sign-in error:", err);

      const clerkError = err.errors?.[0];
      const code = clerkError?.code;

      // Account does not exist → guide to sign-up
      if (code === "form_identifier_not_found") {
        setRedirectingToSignUp(true);
        setError("No account found with this email.");
        // Auto-redirect after 2.5 seconds so the user sees the message
        setTimeout(() => {
          router.push("/sign-up");
        }, 2500);
        return;
      }

      // Wrong password
      if (code === "form_password_incorrect") {
        setError("Incorrect password. Please try again.");
        return;
      }

      // Too many attempts
      if (code === "too_many_requests") {
        setError("Too many login attempts. Please wait a moment and try again.");
        return;
      }

      // Generic fallback — extract the most useful message from Clerk's error shape
      const message =
        clerkError?.longMessage ||
        clerkError?.message ||
        clerkError?.shortMessage ||
        "Sign-in failed. Please try again.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOAuth = async (provider) => {
    setError("");
    try {
      await signIn.authenticateWithRedirect({
        strategy: provider,
        // redirectUrl is the intermediate SSO callback Clerk needs to complete the handshake
        redirectUrl: "/sso-callback",
        redirectUrlComplete: "/",
      });
    } catch (err) {
      console.error("OAuth error:", err);
      const errorMessage =
        err.errors?.[0]?.longMessage ||
        err.errors?.[0]?.message ||
        `Sign-in with ${provider.replace("oauth_", "")} failed.`;
      setError(errorMessage);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] md:grid md:grid-cols-2">
      <div className="relative hidden md:block overflow-hidden">
        <Image
          src="/sign-in.jpg" // Make sure this is in your /public folder
          alt="Sign in"
          fill
          sizes="50vw"
          className="object-cover"
          priority
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[var(--surface-inverse)]/80 via-[var(--surface-inverse)]/10 to-transparent" />
        <div className="absolute bottom-8 left-8 flex items-center gap-3 text-[var(--surface-inverse-foreground)]">
          {/* Sits on the dark image overlay in both themes, so use the inverse colours */}
          <BrandMark className="h-9 w-9" inverse />
          <span className="font-display text-3xl font-semibold lowercase tracking-tight">gathr</span>
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[400px]">
          <div className="text-center mb-8">
            <h2 className="font-display text-[2rem] leading-tight font-semibold text-[var(--foreground)]">Welcome Back</h2>
            <p className="text-[var(--muted-foreground)] text-sm mt-2">
              Sign in to continue to your account
            </p>
          </div>

          <div className="flex flex-col gap-3 mb-6">
            <button
              onClick={() => handleOAuth("oauth_google")}
              className="btn btn-outline btn-block"
            >
              <img
                src="https://www.svgrepo.com/show/475656/google-color.svg"
                alt="Google"
                className="w-5 h-5"
              />
              <span className="text-sm font-medium text-[var(--foreground)]">
                Continue with Google
              </span>
            </button>

            <button
              onClick={() => handleOAuth("oauth_github")}
              className="btn btn-outline btn-block"
            >
              <img
                src="https://www.svgrepo.com/show/512317/github-142.svg"
                alt="GitHub"
                className="w-5 h-5 dark:invert"
              />
              <span className="text-sm font-medium text-[var(--foreground)]">
                Continue with GitHub
              </span>
            </button>
          </div>

          <div className="relative flex items-center mb-6">
            <div className="flex-grow border-t border-[var(--border)]"></div>
            <span className="mx-3 text-xs font-semibold tracking-[0.08em] text-[var(--muted-foreground)]">OR</span>
            <div className="flex-grow border-t border-[var(--border)]"></div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="signin-email" className="block text-sm font-medium text-[var(--foreground)]">
                Email
              </label>
              <input
                id="signin-email"
                autoComplete="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="input mt-1.5 w-full"
              />
            </div>

            <div>
              <label htmlFor="signin-password" className="block text-sm font-medium text-[var(--foreground)]">
                Password
              </label>
              <input
                id="signin-password"
                autoComplete="current-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="input mt-1.5 w-full"
              />
            </div>

            {/* Display error message here */}
            {error && (
              <div role="alert" className="rounded-[var(--radius-md)] bg-[var(--destructive-soft)] border border-[var(--destructive)]/30 px-4 py-3 text-sm text-center text-[var(--destructive-soft-foreground)]">
                <p className="font-medium">{error}</p>
                {redirectingToSignUp && (
                  <p className="mt-1.5">
                    Redirecting to sign-up…{" "}
                    <a href="/sign-up" className="underline underline-offset-2 font-semibold">
                      Go now
                    </a>
                  </p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              aria-busy={isLoading || undefined}
              className="btn btn-lg btn-primary btn-block"
            >
              {isLoading && <span className="spinner" aria-hidden="true" />}
              {isLoading ? "Signing In..." : "Sign In"}
            </button>
          </form>

          <p className="text-sm text-[var(--muted-foreground)] text-center mt-6">
            Don&apos;t have an account?{" "}
            <a
              href="/sign-up"
              className="link font-semibold"
            >
              Sign Up
            </a>
          </p>
        </div>
      </div>
    </div>
  ); 
}
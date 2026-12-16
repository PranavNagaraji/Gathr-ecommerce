"use client";
import React, { useState, useEffect, useRef } from "react";
import { useSignUp } from "@clerk/nextjs";
import BrandMark from "@/components/ui/BrandMark";

const roleOptions = [
  {
    value: "customer",
    title: "Customer",
    description: "Shop and buy products from local merchants",
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
      </svg>
    ),
  },
  {
    value: "merchant",
    title: "Merchant",
    description: "Sell products & manage your store",
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5m0 0h4m-4 0V11m0 0V5a2 2 0 012-2h2a2 2 0 012 2v6" />
      </svg>
    ),
  },
  {
    value: "carrier",
    title: "Carrier",
    description: "Deliver orders & earn on flexible shifts",
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1m-6 0a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
      </svg>
    ),
  },
];

const Signup = () => {
  const { isLoaded, signUp, setActive } = useSignUp();
  const [role, setRole] = useState("customer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pendingVerification, setPendingVerification] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const confirmBtnRef = useRef(null);
  const roleCardContainerRef = useRef(null);

  // Keyboard accessibility for modal (Escape key listener)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (showConfirmModal && e.key === "Escape") {
        setShowConfirmModal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showConfirmModal]);

  // Focus trap / focus management when modal opens/closes
  useEffect(() => {
    if (showConfirmModal) {
      setTimeout(() => {
        confirmBtnRef.current?.focus();
      }, 50);
    }
  }, [showConfirmModal]);

  if (!isLoaded) return null;

  const handleFormSubmitClick = (e) => {
    e.preventDefault();
    setError("");
    if (!role) {
      setError("Please select a role to continue.");
      return;
    }
    // Show confirmation modal before calling signUp.create()
    setShowConfirmModal(true);
  };

  const handleConfirmSignUp = async () => {
    setShowConfirmModal(false);
    setError("");
    setIsSubmitting(true);

    try {
      await signUp.create({
        emailAddress: email,
        password,
        unsafeMetadata: { intended_role: role },
      });
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      setPendingVerification(true);
    } catch (err) {
      console.error("Sign-up error:", JSON.stringify(err, null, 2));
      const clerkError = err.errors?.[0];
      const msg =
        clerkError?.longMessage ||
        clerkError?.message ||
        "Sign-up failed. Please try again.";
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelModal = () => {
    setShowConfirmModal(false);
    setTimeout(() => {
      roleCardContainerRef.current?.focus();
    }, 50);
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const completeSignUp = await signUp.attemptEmailAddressVerification({ code });
      if (completeSignUp.status === "complete") {
        await setActive({ session: completeSignUp.createdSessionId });
        window.location.href = `/auth-callback?role=${role}`;
      } else {
        setError("Verification could not be completed. Please try again.");
      }
    } catch (err) {
      console.error("Verification error:", JSON.stringify(err, null, 2));
      const clerkError = err.errors?.[0];
      const msg =
        clerkError?.longMessage ||
        clerkError?.message ||
        "Invalid code. Please try again.";
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOAuth = async (provider) => {
    setError("");
    if (!role) {
      setError("Please select a role first to continue with OAuth.");
      return;
    }
    try {
      if (typeof window !== "undefined") {
        sessionStorage.setItem("intended_role", role);
      }
      await signUp.authenticateWithRedirect({
        strategy: provider,
        redirectUrl: "/sso-callback",
        redirectUrlComplete: `/auth-callback?role=${role}`,
        unsafeMetadata: { intended_role: role },
      });
    } catch (err) {
      console.error("OAuth error:", JSON.stringify(err, null, 2));
      const clerkError = err.errors?.[0];
      const msg =
        clerkError?.longMessage ||
        clerkError?.message ||
        `Sign-up with ${provider.replace("oauth_", "")} failed.`;
      setError(msg);
    }
  };

  const selectedRoleObj = roleOptions.find((r) => r.value === role) || roleOptions[0];

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] md:grid md:grid-cols-2 relative">
      <div className="flex items-center justify-center px-6 sm:px-10 lg:px-16 py-10">
        <div className="w-full max-w-md">
          {/* Heading */}
          <div className="text-center mb-6">
            <h2 className="font-display text-[2rem] leading-tight font-semibold text-[var(--foreground)]">Create your account</h2>
            <p className="text-[var(--muted-foreground)] text-sm mt-2">
              Select your role, then continue with email or social sign in
            </p>
          </div>

          {/* Role selection radio-cards */}
          <div className="mb-6" ref={roleCardContainerRef} tabIndex={-1}>
            <label className="block text-sm font-semibold text-[var(--foreground)] mb-2.5">
              I want to join Gathr as:
            </label>
            <div className="grid grid-cols-1 gap-2.5" role="radiogroup" aria-label="Select your role">
              {roleOptions.map((r) => {
                const isSelected = role === r.value;
                return (
                  <button
                    key={r.value}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => {
                      setRole(r.value);
                      setError("");
                    }}
                    className={`flex items-center gap-3.5 p-3.5 rounded-[var(--radius-lg)] border text-left transition-[background-color,border-color,box-shadow] duration-150 ease-standard cursor-pointer ${
                      isSelected
                        ? "border-[var(--primary)] bg-[var(--secondary)] text-[var(--foreground)] ring-1 ring-inset ring-[var(--primary)]"
                        : "border-[var(--border)] bg-[var(--card)] hover:bg-[var(--accent)]/50 hover:border-[var(--input)] text-[var(--foreground)]"
                    }`}
                  >
                    <div
                      className={`p-2.5 rounded-lg shrink-0 ${
                        isSelected ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "bg-[var(--muted)] text-[var(--muted-foreground)]"
                      }`}
                    >
                      {r.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-[var(--foreground)]">{r.title}</span>
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            isSelected ? "border-[var(--primary)] bg-[var(--primary)]" : "border-[var(--input)]"
                          }`}
                        >
                          {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-[var(--primary-foreground)]" />}
                        </div>
                      </div>
                      <p className="text-xs text-[var(--muted-foreground)] mt-0.5 truncate">{r.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Social Auth */}
          <div className="flex flex-col gap-3 mb-6">
            <button
              type="button"
              disabled={!role}
              onClick={() => handleOAuth("oauth_google")}
              title={!role ? "Select a role first" : "Continue with Google"}
              className="btn btn-outline btn-block font-medium"
            >
              <img
                src="https://www.svgrepo.com/show/475656/google-color.svg"
                alt="Google"
                className="w-5 h-5"
              />
              <span>Continue with Google</span>
            </button>
            <button
              type="button"
              disabled={!role}
              onClick={() => handleOAuth("oauth_github")}
              title={!role ? "Select a role first" : "Continue with GitHub"}
              className="btn btn-outline btn-block font-medium"
            >
              <img
                src="https://www.svgrepo.com/show/512317/github-142.svg"
                alt="GitHub"
                className="w-5 h-5 dark:invert"
              />
              <span>Continue with GitHub</span>
            </button>
          </div>

          <div className="relative flex items-center mb-6">
            <div className="flex-grow border-t border-[var(--border)]"></div>
            <span className="mx-3 text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)] font-semibold">or email</span>
            <div className="flex-grow border-t border-[var(--border)]"></div>
          </div>

          {/* Error banner */}
          {error && (
            <div role="alert" className="mb-4 rounded-[var(--radius-md)] bg-[var(--destructive-soft)] border border-[var(--destructive)]/30 px-4 py-3 text-sm text-center text-[var(--destructive-soft-foreground)] font-medium">
              {error}
            </div>
          )}

          {!pendingVerification ? (
            <form onSubmit={handleFormSubmitClick} className="space-y-4">
              <div>
                <label htmlFor="signup-email" className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Email address</label>
                <input
                  id="signup-email"
                  autoComplete="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@example.com"
                  className="input w-full"
                />
              </div>

              <div>
                <label htmlFor="signup-password" className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Password</label>
                <input
                  id="signup-password"
                  autoComplete="new-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="input w-full"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting || !role}
                className="btn btn-lg btn-primary btn-block"
              >
                {isSubmitting ? "Creating account…" : "Sign Up with Email"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              <div>
                <label htmlFor="signup-code" className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                  Verification code sent to <span className="font-semibold">{email}</span>
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                  placeholder="Enter 6-digit code"
                  id="signup-code"
                  autoComplete="one-time-code"
                  className="input w-full font-mono text-xl tabular-nums tracking-[0.3em] text-center"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-lg btn-primary btn-block"
              >
                {isSubmitting ? "Verifying…" : "Verify & Continue"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPendingVerification(false);
                  setError("");
                }}
                className="w-full text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors duration-150 py-2 cursor-pointer"
              >
                ← Back to registration
              </button>
            </form>
          )}

          {/* Footer */}
          <p className="text-sm text-[var(--muted-foreground)] text-center mt-6">
            Already have an account?{" "}
            <a href="/sign-in" className="link font-semibold">
              Sign In
            </a>
          </p>
        </div>
      </div>

      <div className="relative hidden md:block overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/sign-up.jpg"
          alt="Sign up background"
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[var(--surface-inverse)]/80 via-[var(--surface-inverse)]/10 to-transparent" />
        <div className="absolute bottom-8 left-8 flex items-center gap-3 text-[var(--surface-inverse-foreground)]">
          {/* Sits on the dark image overlay in both themes, so use the inverse colours */}
          <BrandMark className="h-9 w-9" inverse />
          <span className="font-display text-3xl font-semibold lowercase tracking-tight">gathr</span>
        </div>
      </div>

      {/* Role Confirmation Modal */}
      {showConfirmModal && (
        <div
          className="modal-backdrop flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
          onClick={handleCancelModal}
        >
          <div
            className="modal-panel w-full max-w-md p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-[var(--secondary)] text-[var(--secondary-foreground)] rounded-[var(--radius-md)]">
                {selectedRoleObj.icon}
              </div>
              <div>
                <h3 id="confirm-modal-title" className="text-lg font-semibold text-[var(--foreground)]">
                  Confirm your role
                </h3>
                <p className="text-xs text-[var(--muted-foreground)]">Please confirm before proceeding</p>
              </div>
            </div>

            <div className="py-3 border-y border-[var(--border)] text-sm text-[var(--muted-foreground)]">
              You selected <span className="font-semibold text-[var(--foreground)]">{selectedRoleObj.title}</span> ({selectedRoleObj.description}). Is this correct?
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={handleCancelModal}
                className="btn btn-outline"
              >
                No, go back
              </button>
              <button
                type="button"
                ref={confirmBtnRef}
                onClick={handleConfirmSignUp}
                className="btn btn-primary"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Signup;
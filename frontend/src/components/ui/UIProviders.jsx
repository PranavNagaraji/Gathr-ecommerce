"use client";
import React from "react";
import { Toaster } from "react-hot-toast";
import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import LangSync from "@/components/theme/LangSync";
import RouteTransitionOverlay from "@/components/loaders/RouteTransitionOverlay";
import PageAnimator from "@/components/motion/PageAnimator";
import { lightTokens } from "@/components/theme/tokens";
import "@/lib/i18n";
import "@/lib/axios-bootstrap";

export default function UIProviders({ children }) {
  return (
    <ThemeProvider>
      {/* Framer Motion skips transform/layout animation when the OS asks for reduced motion */}
      <MotionConfig reducedMotion="user">
        <LangSync />
        <RouteTransitionOverlay />
        <PageAnimator>
          {children}
        </PageAnimator>
        <Toaster
          position="top-right"
          containerStyle={{ zIndex: 100 }}
          toastOptions={{
            duration: 3000,
            style: {
              background: "var(--popover)",
              color: "var(--popover-foreground)",
              border: "1px solid var(--border)",
              borderRadius: "12px",
              boxShadow: "var(--elev-3)",
              fontSize: "0.875rem",
              padding: "10px 14px",
            },
            success: {
              iconTheme: { primary: lightTokens.success, secondary: "#FFFFFF" },
            },
            error: {
              iconTheme: { primary: lightTokens.destructive, secondary: "#FFFFFF" },
            },
          }}
        />
      </MotionConfig>
    </ThemeProvider>
  );
}

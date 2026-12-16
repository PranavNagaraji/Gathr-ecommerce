// ✅ NO 'use client' here — root layout MUST be a server component in Next.js App Router.
// usePathname() lives inside ConditionalLayout.jsx (a separate 'use client' component).
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import {
  Fraunces,
  Instrument_Sans,
  Geist_Mono,
  Noto_Sans_Devanagari,
  Noto_Sans_Telugu,
  Noto_Sans_Tamil,
} from "next/font/google";
import UIProviders from "@/components/ui/UIProviders";
import ConditionalLayout from "@/components/ConditionalLayout";

// UI / body face — has tabular figures for ₹ prices and KPIs.
const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
  display: "swap",
});

// Editorial display face (headlines only).
const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["opsz", "SOFT", "WONK"],
  variable: "--font-fraunces",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

// Indic fallbacks for the hi / te / ta locales. Not preloaded: the browser only
// downloads them when those scripts actually appear on the page.
const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-noto-deva",
  display: "swap",
  preload: false,
});
const notoTelugu = Noto_Sans_Telugu({
  subsets: ["telugu"],
  variable: "--font-noto-telu",
  display: "swap",
  preload: false,
});
const notoTamil = Noto_Sans_Tamil({
  subsets: ["tamil"],
  variable: "--font-noto-taml",
  display: "swap",
  preload: false,
});

export const metadata = {
  title: "Gathr",
  description: "Gathr — Your local marketplace",
};

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF7F2" },
    { media: "(prefers-color-scheme: dark)", color: "#13110E" },
  ],
};

// Applies the saved (or OS) theme and language before first paint to avoid a flash.
const noFlashScript = `(function(){try{var d=document.documentElement;var s=localStorage.getItem('theme');var dark=s?s==='dark':(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(dark)d.classList.add('dark');var l=localStorage.getItem('language');if(l)d.lang=l.split('-')[0];}catch(e){}})();`;

const fontVariables = [
  instrumentSans.variable,
  fraunces.variable,
  geistMono.variable,
  notoDevanagari.variable,
  notoTelugu.variable,
  notoTamil.variable,
].join(" ");

export default function RootLayout({ children }) {
  return (
    <ClerkProvider>
      <html lang="en" className={fontVariables} suppressHydrationWarning>
        <head>
          <script dangerouslySetInnerHTML={{ __html: noFlashScript }} />
        </head>

        <body className="font-sans">
          <div id="clerk-captcha" />
          <UIProviders>
            <ConditionalLayout>
              {children}
            </ConditionalLayout>
          </UIProviders>
        </body>
      </html>
    </ClerkProvider>
  );
}

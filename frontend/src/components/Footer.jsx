"use client";

import Link from "next/link";
import { Mail } from "lucide-react";
import { motion } from "framer-motion";
import { EASE } from "@/components/motion/tokens";

const linkClass =
  "group relative inline-flex items-center gap-2 rounded-sm text-[var(--surface-inverse-muted)] transition-colors duration-150 ease-standard hover:text-[var(--surface-inverse-foreground)] focus-visible:text-[var(--surface-inverse-foreground)] focus-visible:outline-[var(--surface-inverse-foreground)]";

// Underline grows with transform (no layout properties animated).
const underlineClass =
  "absolute left-0 -bottom-0.5 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-200 ease-standard group-hover:scale-x-100 group-focus-visible:scale-x-100";

export default function Footer() {
  const fadeUp = {
    hidden: { opacity: 0, y: 8 },
    show: { opacity: 1, y: 0, transition: { duration: 0.26, ease: EASE.enter } },
  };

  return (
    <footer className="mt-16 bg-[var(--surface-inverse)] text-[var(--surface-inverse-foreground)]">
      <motion.div
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid gap-10 md:grid-cols-4"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.3 }}
        variants={{
          show: { transition: { staggerChildren: 0.05 } }
        }}
      >
        {/* Logo + About */}
        <motion.div className="md:col-span-2 space-y-4" variants={fadeUp}>
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Gathr"
              className="h-8 w-8 object-contain"
            />
            <span className="font-display text-2xl font-semibold lowercase tracking-tight">gathr</span>
          </div>
          <p className="text-sm text-[var(--surface-inverse-muted)] leading-6 max-w-md">
            Bringing local merchants, customers, and carriers together on a single, seamless platform.
          </p>
        </motion.div>

        {/* Company Links */}
        <motion.div variants={fadeUp}>
          <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--surface-inverse-foreground)] mb-4">
            Company
          </h3>
          <ul className="space-y-2.5 text-sm">
            {[
              { href: "/about", label: "About" },
              { href: "/", label: "Shops" },
            ].map(({ href, label }) => (
              <li key={label}>
                <Link href={href} className={linkClass}>
                  <span className="relative">
                    {label}
                    <span aria-hidden="true" className={underlineClass}></span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </motion.div>

        {/* Support Emails */}
        <motion.div variants={fadeUp}>
          <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--surface-inverse-foreground)] mb-4">
            Support
          </h3>
          <ul className="space-y-2.5 text-sm">
            {[
              "pranavnagaraji22@gmail.com",
            ].map((email) => (
              <li key={email}>
                <Link href={`mailto:${email}`} className={linkClass}>
                  <Mail size={14} aria-hidden="true" className="shrink-0" />
                  <span className="relative inline-block">
                    {email}
                    <span aria-hidden="true" className={underlineClass}></span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </motion.div>
      </motion.div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto py-5 px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-[var(--surface-inverse-muted)]">
          <p>© {new Date().getFullYear()} Gathr. All rights reserved.</p>
          <p>Made by Team Gathr</p>
        </div>
      </div>
    </footer>
  );
}

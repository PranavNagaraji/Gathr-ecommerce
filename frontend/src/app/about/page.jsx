"use client";

import Link from "next/link";
import axios from "axios";
import { useState } from "react";
import { useAuth, useUser } from "@clerk/nextjs";
import { CheckCircle2, AlertCircle } from "lucide-react";

export default function AboutPage() {
  const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
  const { getToken } = useAuth();
  const { user } = useUser();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setStatus("");
    if (!message.trim()) { setStatus("Please enter a message."); return; }

    try {
      setSubmitting(true);
      const token = await getToken().catch(() => null);
      const whoEmail = user?.primaryEmailAddress?.emailAddress || email || "";
      const clerkId = user?.id || null;

      await axios.post(
        `${API_URL}/api/complaints/create`,
        { name, email: whoEmail || email, message, clerkId },
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );

      setStatus("Thanks! Your complaint has been recorded.");
      setName(""); setEmail(""); setMessage("");
    } catch (e) {
      setStatus("Failed to send. Please try again later.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] pt-12">

      {/* HERO */}
      <section className="relative py-24 overflow-hidden">

        <div className="max-w-5xl mx-auto px-4 sm:px-6 relative text-center">
          <h1 className="font-display text-[clamp(2.25rem,3vw+1rem,3.25rem)] font-semibold tracking-[-0.015em] leading-[1.08]">
            Designed for Communities.  
            <span className="block italic text-[var(--primary)] mt-2">Built for Everyone.</span>
          </h1>

          <p className="mt-6 text-lg md:text-xl text-[var(--muted-foreground)] max-w-3xl mx-auto leading-relaxed">
            Gathr brings the simplicity and elegance of modern digital commerce  
            into everyday local shopping — creating a seamless, human-centered experience  
            for customers, merchants, and carriers alike.
          </p>
        </div>
      </section>

      {/* BRAND STATEMENT */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <div className="card rounded-2xl p-8 md:p-10 text-center">
          <p className="font-display text-2xl md:text-3xl font-medium text-[var(--foreground)] leading-snug">
            “At Gathr, we believe the future of commerce is not just digital —  
            it is <span className="text-[var(--primary)]">local, connected, and beautifully simple</span>.”
          </p>
        </div>
      </section>

      {/* TWO CARD SECTIONS */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 grid md:grid-cols-2 gap-6 md:gap-8">
        
        {/* Mission */}
        <div className="card rounded-2xl p-8 md:p-10">
          <h2 className="font-display text-3xl font-semibold mb-5">Our Mission</h2>
          <p className="text-[var(--muted-foreground)] text-lg leading-8">
            To empower local ecosystems with world-class technology,  
            giving small businesses the digital edge they need to thrive.  
            We remove friction, accelerate growth, and ensure every community  
            has access to modern commerce tools — without losing its human touch.
          </p>
        </div>

        {/* Offerings */}
        <div className="card rounded-2xl p-8 md:p-10">
          <h2 className="font-display text-3xl font-semibold mb-5">What We Offer</h2>
          <ul className="space-y-4 text-lg text-[var(--muted-foreground)] leading-8">
            <li className="flex items-start gap-3">
              <span className="text-[var(--primary)] mt-1" aria-hidden="true">•</span>
              A beautifully simple shopping experience for customers
            </li>
            <li className="flex items-start gap-3">
              <span className="text-[var(--primary)] mt-1" aria-hidden="true">•</span>
              Smart management tools & analytics for merchants
            </li>
            <li className="flex items-start gap-3">
              <span className="text-[var(--primary)] mt-1" aria-hidden="true">•</span>
              Flexible earning opportunities for carriers
            </li>
            <li className="flex items-start gap-3">
              <span className="text-[var(--primary)] mt-1" aria-hidden="true">•</span>
              Secure authentication, payments, and encrypted communication
            </li>
            <li className="flex items-start gap-3">
              <span className="text-[var(--primary)] mt-1" aria-hidden="true">•</span>
              Ultra-efficient routing, tracking, and delivery optimization
            </li>
          </ul>
        </div>
      </section>

      {/* Minimalist Info Strip */}
      <section className="bg-[var(--card)] py-16 border-t border-b border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid md:grid-cols-3 gap-10 text-center">
          <div>
            <h3 className="text-4xl font-semibold tabular-nums tracking-tight">10k+</h3>
            <p className="text-[var(--muted-foreground)] mt-2">Daily Shoppers</p>
          </div>
          <div>
            <h3 className="text-4xl font-semibold tabular-nums tracking-tight">1200+</h3>
            <p className="text-[var(--muted-foreground)] mt-2">Local Merchants</p>
          </div>
          <div>
            <h3 className="text-4xl font-semibold tabular-nums tracking-tight">500+</h3>
            <p className="text-[var(--muted-foreground)] mt-2">Active Carriers</p>
          </div>
        </div>
      </section>

      {/* CONTACT FORM */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-20">
        <div className="card rounded-2xl p-6 sm:p-10">
          <h2 className="font-display text-4xl font-semibold mb-8">Contact Us</h2>

          <form className="grid gap-6 md:grid-cols-2" onSubmit={onSubmit}>

            <div className="flex flex-col gap-2">
              <label htmlFor="about-name" className="text-sm font-medium">Name</label>
              <input
                id="about-name"
                value={name}
                suppressHydrationWarning={true}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="input w-full text-base"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="about-email" className="text-sm font-medium">Email</label>
              <input
                id="about-email"
                type="email"
                value={email}
                suppressHydrationWarning={true}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input w-full text-base"
              />
            </div>

            <div className="md:col-span-2 flex flex-col gap-2">
              <label htmlFor="about-message" className="text-sm font-medium">Message</label>
              <textarea
                id="about-message"
                rows={6}
                value={message}
                suppressHydrationWarning={true}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How can we assist you?"
                className="input w-full text-base"
              />
            </div>

            <div className="md:col-span-2 flex flex-wrap items-center gap-4">
              <button
                type="submit"
                disabled={submitting}
                suppressHydrationWarning={true}
                aria-busy={submitting || undefined}
                className="btn btn-lg btn-primary"
              >
                {submitting && <span className="spinner" aria-hidden="true" />}
                {submitting ? "Sending…" : "Send Message"}
              </button>

              {status && (
                <p
                  role="status"
                  className={`inline-flex items-center gap-2 text-base font-medium ${
                    status.startsWith("Thanks")
                      ? "text-[var(--success-soft-foreground)]"
                      : "text-[var(--destructive-soft-foreground)]"
                  }`}
                >
                  {status.startsWith("Thanks") ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <AlertCircle className="h-4 w-4" aria-hidden="true" />}
                  {status}
                </p>
              )}
            </div>
          </form>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="text-center pb-16">
        <Link
          href="/"
          className="text-sm underline underline-offset-2 text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors duration-150"
        >
          Back to Home
        </Link>
      </footer>

    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      if (typeof window !== "undefined" && localStorage.getItem("adminAuthed") === "true") {
        router.replace("/admin");
      }
    } catch {}
  }, [router]);

  const onSubmit = (e) => {
    e.preventDefault();
    setError("");
    const ok = email.trim().toLowerCase() === "admin@gmail.com" && password === "admin@123";
    if (!ok) {
      setError("Invalid credentials");
      return;
    }
    try {
      localStorage.setItem("adminAuthed", "true");
    } catch {}
    router.push("/admin");
  };

  return (
    <main className="min-h-screen grid place-items-center bg-[var(--background)] text-[var(--foreground)] p-6">
      <div className="card w-full max-w-sm p-6 shadow-md">
        <h1 className="font-display text-2xl font-semibold tracking-tight mb-1">Admin Login</h1>
        <p className="text-sm text-[var(--muted-foreground)] mb-6">Use the provided admin credentials.</p>
        <form onSubmit={onSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <label htmlFor="admin-email" className="text-sm font-medium">Email</label>
            <input id="admin-email" autoComplete="username" value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="Admin email" className="input w-full" />
          </div>
          <div className="grid gap-2">
            <label htmlFor="admin-password" className="text-sm font-medium">Password</label>
            <input id="admin-password" autoComplete="current-password" type="password" value={password} onChange={(e)=>setPassword(e.target.value)} placeholder="Password" className="input w-full" />
          </div>
          {error && <div role="alert" className="rounded-[var(--radius-md)] bg-[var(--destructive-soft)] px-3 py-2 text-sm text-[var(--destructive-soft-foreground)]">{error}</div>}
          <button type="submit" className="btn btn-lg btn-primary btn-block mt-2">Sign in</button>
        </form>
      </div>
    </main>
  );
}

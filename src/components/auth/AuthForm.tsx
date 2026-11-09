"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

type AuthFormProps = {
  mode: "login" | "register";
};

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isRegister = mode === "register";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);

    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();

      if (!response.ok) {
        setError(result.error || "Could not sign in.");
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Could not connect. Check your internet connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f7fb] px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <Link href="/login" className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-violet-600 text-lg font-bold text-white">P</span>
          <span className="text-xl font-bold tracking-tight text-slate-900">prolance</span>
        </Link>

        <h1 className="mt-8 text-2xl font-bold text-slate-900">
          {isRegister ? "Create your account" : "Welcome back"}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {isRegister ? "Start organizing your freelance work." : "Sign in to your freelance workspace."}
        </p>

        <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
          {isRegister && (
            <label className="block text-sm font-medium text-slate-700">
              Your name
              <input name="name" required minLength={2} maxLength={80} autoComplete="name" className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100" />
            </label>
          )}
          <label className="block text-sm font-medium text-slate-700">
            Email
            <input name="email" type="email" required maxLength={254} autoComplete="email" className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100" />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Password
            <input name="password" type="password" required minLength={isRegister ? 8 : 1} maxLength={100} autoComplete={isRegister ? "new-password" : "current-password"} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100" />
            {isRegister && <span className="mt-1 block text-xs text-slate-400">Use at least 8 characters.</span>}
          </label>

          {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

          <button type="submit" disabled={busy} className="h-11 w-full rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60">
            {busy ? "Please wait..." : isRegister ? "Create account" : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          {isRegister ? "Already have an account?" : "New to Prolance?"}{" "}
          <Link className="font-semibold text-violet-700 hover:text-violet-800" href={isRegister ? "/login" : "/register"}>
            {isRegister ? "Sign in" : "Create account"}
          </Link>
        </p>
      </div>
    </main>
  );
}

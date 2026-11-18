"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";

type SettingsForm = {
  name: string;
  email: string;
  currentPassword: string;
  newPassword: string;
};

export default function AccountSettings({ name, email }: { name: string; email: string }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SettingsForm>({
    defaultValues: { name, email, currentPassword: "", newPassword: "" },
  });

  async function saveSettings(values: SettingsForm) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save your settings.");
      reset({ name: data.user.name, email: data.user.email, currentPassword: "", newPassword: "" });
      setMessage("Your account settings have been saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save your settings.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div><p className="text-sm font-semibold text-violet-700">Your account</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Settings</h1><p className="mt-2 text-sm text-slate-500">Update your profile and password.</p></div>
      <form onSubmit={handleSubmit(saveSettings)} className="max-w-2xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <section>
          <h2 className="font-semibold text-slate-900">Profile</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">Name<input {...register("name", { required: "Enter your name.", minLength: { value: 2, message: "Use at least 2 characters." }, maxLength: 80 })} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-violet-400" />{errors.name && <span className="mt-1 block text-xs text-red-600">{errors.name.message}</span>}</label>
            <label className="block text-sm font-medium text-slate-700">Email<input type="email" {...register("email", { required: "Enter your email.", maxLength: 254 })} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-violet-400" />{errors.email && <span className="mt-1 block text-xs text-red-600">{errors.email.message}</span>}</label>
          </div>
        </section>

        <section className="border-t border-slate-100 pt-5">
          <h2 className="font-semibold text-slate-900">Change password</h2>
          <p className="mt-1 text-xs text-slate-500">Leave both password fields blank to keep your current password.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">Current password<input type="password" autoComplete="current-password" {...register("currentPassword")} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-violet-400" /></label>
            <label className="block text-sm font-medium text-slate-700">New password<input type="password" autoComplete="new-password" {...register("newPassword", { validate: (value) => !value || value.length >= 8 || "Use at least 8 characters." })} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-violet-400" />{errors.newPassword && <span className="mt-1 block text-xs text-red-600">{errors.newPassword.message}</span>}</label>
          </div>
        </section>

        {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {message && <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</p>}
        <div className="flex justify-end border-t border-slate-100 pt-4"><button type="submit" disabled={busy} className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60">{busy ? "Saving..." : "Save settings"}</button></div>
      </form>
    </div>
  );
}

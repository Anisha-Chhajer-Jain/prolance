"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Settings } from "lucide-react";

export default function ProfileMenu({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    setError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Could not sign out. Please try again.");
      router.replace("/login");
      router.refresh();
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : "Could not sign out.");
    }
  }

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} aria-label="Open profile menu" aria-expanded={open} className="flex size-9 items-center justify-center rounded-full bg-violet-100 text-sm font-semibold text-violet-700">
        {name.slice(0, 1).toUpperCase()}
      </button>
      {open && (
        <>
          <button className="fixed inset-0 z-20 cursor-default" aria-label="Close profile menu" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-12 z-30 w-60 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
            <p className="truncate px-2 pt-1 text-sm font-semibold text-slate-900">{name}</p>
            <p className="truncate px-2 pb-3 pt-1 text-xs text-slate-500">{email}</p>
            {error && <p role="alert" className="px-2 py-2 text-xs text-red-600">{error}</p>}
            <Link href="/dashboard/settings" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-slate-600 hover:bg-slate-50"><Settings size={16} />Account settings</Link>
            <button onClick={signOut} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-red-600 hover:bg-red-50"><LogOut size={16} />Sign out</button>
          </div>
        </>
      )}
    </div>
  );
}

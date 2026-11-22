"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut, Settings } from "lucide-react";

export default function ProfileMenu({ name, email }: { name: string; email: string }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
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
            <Link href="/dashboard/settings" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-slate-600 hover:bg-slate-50"><Settings size={16} />Workspace settings</Link>
            <button onClick={handleLogout} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-red-600 hover:bg-red-50"><LogOut size={16} />Sign out</button>
          </div>
        </>
      )}
    </div>
  );
}

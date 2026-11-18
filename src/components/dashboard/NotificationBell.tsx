"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell } from "lucide-react";

type ActivityItem = {
  _id: string;
  description: string;
  action: string;
  createdAt: string;
  projectId: { title: string } | null;
  clientId: { name: string } | null;
};

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function toggleNotifications() {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (!nextOpen) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/activity");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load notifications.");
      setItems(data.activities);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative">
      <button onClick={toggleNotifications} aria-label="Open recent activity" aria-expanded={open} className="flex size-9 items-center justify-center rounded-full border border-slate-200 text-slate-500 hover:bg-violet-50 hover:text-violet-700">
        <Bell size={17} aria-hidden="true" />
      </button>
      {open && (
        <>
          <button className="fixed inset-0 z-20 cursor-default" aria-label="Close notifications" onClick={() => setOpen(false)} />
          <section className="absolute right-0 top-12 z-30 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between"><h2 className="font-semibold text-slate-900">Recent activity</h2><Link href="/dashboard" onClick={() => setOpen(false)} className="text-xs font-semibold text-violet-700">View all</Link></div>
            {loading ? <p className="py-6 text-center text-sm text-slate-500">Loading activity...</p> : error ? <p role="alert" className="py-4 text-sm text-red-600">{error}</p> : items.length ? (
              <div className="mt-3 max-h-80 divide-y divide-slate-100 overflow-y-auto">
                {items.map((item) => <div key={item._id} className="py-3"><p className="text-sm text-slate-700">{item.description}</p><p className="mt-1 text-xs text-slate-400">{new Date(item.createdAt).toLocaleString()}</p></div>)}
              </div>
            ) : <p className="py-6 text-center text-sm text-slate-500">No recent activity.</p>}
          </section>
        </>
      )}
    </div>
  );
}

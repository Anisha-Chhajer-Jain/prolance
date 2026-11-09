import { Suspense } from "react";
import { redirect } from "next/navigation";
import Sidebar from "@/components/dashboard/Sidebar";
import CurrentDate from "@/components/dashboard/CurrentDate";
import { Bell, Search } from "lucide-react";
import { getSessionUser } from "@/lib/auth";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen bg-[#f7f7fb] lg:flex">
      <Suspense fallback={null}>
        <Sidebar />
      </Suspense>

      <div className="min-w-0 flex-1 lg:ml-64">
        <header className="sticky top-0 z-10 flex min-h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-8">
          <div className="relative hidden w-full max-w-sm sm:block">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              disabled
              aria-label="Workspace search, coming in a later phase"
              placeholder="Search will be available soon"
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm text-slate-500 outline-none disabled:cursor-not-allowed"
            />
          </div>

          <div className="ml-auto flex items-center gap-4">
            <CurrentDate />
            <span
              className="flex size-9 items-center justify-center rounded-full border border-slate-200 text-slate-500"
              title="Notifications will be available in a later phase"
              aria-label="Notifications will be available in a later phase"
            >
              <Bell size={17} aria-hidden="true" />
            </span>
            <span className="flex size-9 items-center justify-center rounded-full bg-violet-100 text-sm font-semibold text-violet-700" title={user.name}>
              {user.name.slice(0, 1).toUpperCase()}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}

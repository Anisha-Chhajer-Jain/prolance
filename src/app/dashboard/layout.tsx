import { Suspense } from "react";
import { redirect } from "next/navigation";
import Sidebar from "@/components/dashboard/Sidebar";
import CurrentDate from "@/components/dashboard/CurrentDate";
import GlobalSearch from "@/components/dashboard/GlobalSearch";
import NotificationBell from "@/components/dashboard/NotificationBell";
import ProfileMenu from "@/components/dashboard/ProfileMenu";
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
          <GlobalSearch />

          <div className="ml-auto flex items-center gap-4">
            <CurrentDate />
            <NotificationBell />
            <ProfileMenu name={user.name} email={user.email} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}

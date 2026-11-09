"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BriefcaseBusiness,
  ChartNoAxesCombined,
  CheckSquare,
  CreditCard,
  Files,
  LayoutDashboard,
  Settings,
  Users,
} from "lucide-react";

const navigationItems = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Clients", href: "/dashboard/clients", icon: Users },
  { label: "Projects", href: "/dashboard/projects", icon: BriefcaseBusiness },
  { label: "Tasks & Milestones", href: "/dashboard/tasks", icon: CheckSquare },
  { label: "Deliverables", href: "/dashboard/deliverables", icon: Files },
  { label: "Payments", href: "/dashboard/payments", icon: CreditCard },
  { label: "Reports", href: "/dashboard/reports", icon: ChartNoAxesCombined },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();

  function renderLinks() {
    return navigationItems.map((item) => {
      const Icon = item.icon;
      const isActive = pathname === item.href;

      return (
        <Link
          key={item.href}
          href={item.href}
          aria-current={isActive ? "page" : undefined}
          className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
            isActive
              ? "bg-violet-100 font-semibold text-violet-700"
              : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
          <span>{item.label}</span>
        </Link>
      );
    });
  }

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-200 bg-white px-5 py-6 lg:flex">
        <Link
          href="/dashboard"
          className="mb-10 flex items-center gap-3 px-2"
          aria-label="Prolance overview"
        >
          <span className="flex size-10 items-center justify-center rounded-xl bg-violet-600 text-lg font-bold text-white">
            P
          </span>
          <span className="text-xl font-bold tracking-tight text-slate-900">
            prolance
          </span>
        </Link>

        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </p>
        <nav className="flex flex-col gap-1">{renderLinks()}</nav>

        <div className="mt-auto rounded-2xl border border-violet-100 bg-violet-50 p-4">
          <p className="text-sm font-semibold text-slate-800">Built for your work</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Keep your freelance projects organized in one place.
          </p>
        </div>
      </aside>

      <nav
        aria-label="Main navigation"
        className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-3 lg:hidden"
      >
        {renderLinks()}
      </nav>
    </>
  );
}

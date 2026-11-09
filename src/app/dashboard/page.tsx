import { BriefcaseBusiness, CheckSquare, CreditCard, Users } from "lucide-react";

const upcomingSections = [
  { title: "Clients", icon: Users },
  { title: "Projects", icon: BriefcaseBusiness },
  { title: "Tasks & milestones", icon: CheckSquare },
  { title: "Payments", icon: CreditCard },
];

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-semibold text-violet-700">Your workspace</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Overview
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
          A calm place to organize your freelance work. We’ll connect your real
          clients, projects, tasks, and payments in the upcoming phases.
        </p>
      </section>

      <section className="rounded-3xl border border-violet-100 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
          <BriefcaseBusiness size={22} aria-hidden="true" />
        </div>
        <h2 className="mt-5 text-xl font-semibold text-slate-900">
          Your freelance workspace is ready
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
          This first phase sets up the dashboard and navigation. No sample
          business numbers are shown; the overview will use your MongoDB data
          once the management features are built.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-900">What’s ahead</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {upcomingSections.map((section) => {
            const Icon = section.icon;

            return (
              <div
                key={section.title}
                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                  <Icon size={18} aria-hidden="true" />
                </span>
                <span className="text-sm font-medium text-slate-700">
                  {section.title}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

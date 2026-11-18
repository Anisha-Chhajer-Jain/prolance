import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity, AlertTriangle, ArrowRight, BriefcaseBusiness, CheckSquare, Clock3, CreditCard, Users } from "lucide-react";
import DashboardCharts from "@/components/dashboard/DashboardCharts";
import { getSessionUser } from "@/lib/auth";
import { formatDateOnly } from "@/lib/dates";
import { connectToDatabase } from "@/lib/mongodb";
import { getDashboardData } from "@/lib/services/dashboard";

const formatter = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  await connectToDatabase();
  const data = await getDashboardData(user._id);

  const cards = [
    { title: "Total clients", value: data.totals.clients, href: "/dashboard/clients", icon: Users, tone: "bg-sky-50 text-sky-700" },
    { title: "Total projects", value: data.totals.projects, href: "/dashboard/projects", icon: BriefcaseBusiness, tone: "bg-violet-50 text-violet-700" },
    { title: "Active projects", value: data.totals.activeProjects, href: "/dashboard/projects", icon: Clock3, tone: "bg-amber-50 text-amber-700" },
    { title: "Completed projects", value: data.totals.completedProjects, href: "/dashboard/projects", icon: CheckSquare, tone: "bg-emerald-50 text-emerald-700" },
    { title: "Total earnings", value: formatter.format(data.totals.earnings), href: "/dashboard/payments", icon: CreditCard, tone: "bg-emerald-50 text-emerald-700" },
    { title: "Outstanding", value: formatter.format(data.totals.outstanding), href: "/dashboard/payments", icon: CreditCard, tone: "bg-rose-50 text-rose-700" },
  ];

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-sm font-semibold text-violet-700">Your workspace</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Good work, {user.name.split(" ")[0]}</h1><p className="mt-2 text-sm text-slate-500">Here’s a current view of your freelance work and finances.</p></div>
        <p className="text-sm text-slate-500">{new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date())}</p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return <Link key={card.title} href={card.href} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-center justify-between"><span className={`flex size-10 items-center justify-center rounded-xl ${card.tone}`}><Icon size={19} /></span><ArrowRight size={16} className="text-slate-300" /></div><p className="mt-4 text-sm text-slate-500">{card.title}</p><p className="mt-1 text-2xl font-bold text-slate-900">{card.value}</p></Link>;
        })}
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <TaskSummary title="Tasks due today" value={data.taskTotals.dueToday} href="/dashboard/tasks" icon={<Clock3 size={17} />} />
        <TaskSummary title="Upcoming this week" value={data.taskTotals.upcoming} href="/dashboard/tasks" icon={<Clock3 size={17} />} />
        <TaskSummary title="Overdue tasks" value={data.taskTotals.overdue} href="/dashboard/tasks" icon={<AlertTriangle size={17} />} warning />
        <TaskSummary title="Completed tasks" value={data.taskTotals.completed} href="/dashboard/tasks" icon={<CheckSquare size={17} />} />
      </section>

      <DashboardCharts projectStatus={data.projectStatus} monthEarnings={data.monthEarnings} projectPayments={data.projectPayments} />

      <section className="grid gap-4 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between"><h2 className="font-semibold text-slate-900">Active projects</h2><Link href="/dashboard/projects" className="text-sm font-semibold text-violet-700">All projects</Link></div>
          {data.activeProjects.length ? <div className="mt-4 space-y-4">{data.activeProjects.map((project) => <div key={String(project._id)}><div className="flex flex-wrap justify-between gap-2 text-sm"><Link href={`/dashboard/projects/${project._id}`} className="font-medium text-slate-800 hover:text-violet-700">{project.title}</Link><span className="text-slate-500">{project.status} · Due {formatDateOnly(project.deadline)}</span></div><div className="mt-2 h-1.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-violet-500" style={{ width: `${project.progress}%` }} /></div><p className="mt-1 text-right text-xs text-slate-400">{project.progress}% task progress</p></div>)}</div> : <EmptyState text="No active projects yet." href="/dashboard/projects" action="Create a project" />}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-slate-900">Tasks due soon</h2>
          <TaskList tasks={[...data.overdueTasks, ...data.taskDueToday, ...data.upcomingTasks].slice(0, 7)} />
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-slate-900">Deadlines in the next 14 days</h2>
          {data.approachingDeadlines.length ? <div className="mt-3 divide-y divide-slate-100">{data.approachingDeadlines.map((project) => <Link key={String(project._id)} href={`/dashboard/projects/${project._id}`} className="flex justify-between gap-3 py-3 text-sm"><span className="font-medium text-slate-700">{project.title}</span><span className="text-amber-700">{formatDateOnly(project.deadline)}</span></Link>)}</div> : <p className="mt-3 text-sm text-slate-500">No project deadlines coming up.</p>}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2"><Activity size={17} className="text-violet-600" /><h2 className="font-semibold text-slate-900">Recent activity</h2></div>
          {data.recentActivity.length ? <div className="mt-3 divide-y divide-slate-100">{data.recentActivity.map((item) => <div key={String(item._id)} className="py-3"><p className="text-sm text-slate-700">{item.description}</p><p className="mt-1 text-xs text-slate-400">{new Date(item.createdAt).toLocaleString()}</p></div>)}</div> : <p className="mt-3 text-sm text-slate-500">Your project and payment updates will appear here.</p>}
        </div>
      </section>
    </div>
  );
}

function TaskSummary({ title, value, href, icon, warning = false }: { title: string; value: number; href: string; icon: React.ReactNode; warning?: boolean }) {
  return <Link href={href} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:border-violet-200"><span className={`flex size-9 items-center justify-center rounded-xl ${warning ? "bg-rose-50 text-rose-700" : "bg-violet-50 text-violet-700"}`}>{icon}</span><span className="min-w-0"><span className="block text-xs text-slate-500">{title}</span><span className="block text-xl font-bold text-slate-900">{value}</span></span></Link>;
}

function TaskList({ tasks }: { tasks: { _id: unknown; title: string; deadline: Date; projectId: { title?: string } | null; status: string }[] }) {
  if (!tasks.length) return <p className="mt-3 text-sm text-slate-500">No open tasks due soon.</p>;
  return <div className="mt-3 divide-y divide-slate-100">{tasks.map((task) => <div key={String(task._id)} className="flex justify-between gap-3 py-3 text-sm"><span className="min-w-0"><span className="block truncate font-medium text-slate-700">{task.title}</span><span className="text-xs text-slate-400">{task.projectId?.title ?? "Project"}</span></span><span className="shrink-0 text-xs text-slate-500">{formatDateOnly(task.deadline)}</span></div>)}</div>;
}

function EmptyState({ text, href, action }: { text: string; href: string; action: string }) {
  return <div className="mt-6 text-center"><p className="text-sm text-slate-500">{text}</p><Link href={href} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-violet-700">{action}<ArrowRight size={14} /></Link></div>;
}

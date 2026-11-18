import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Types } from "mongoose";
import { ArrowLeft, CalendarDays, CheckSquare, CreditCard, Files } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { calculateOutstanding, calculateProgress } from "@/lib/calculations";
import { formatDateOnly } from "@/lib/dates";
import { connectToDatabase } from "@/lib/mongodb";
import Activity from "@/models/Activity";
import Client from "@/models/Client";
import Deliverable from "@/models/Deliverable";
import Payment from "@/models/Payment";
import Project from "@/models/Project";
import Task from "@/models/Task";

export default async function ProjectWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) notFound();
  await connectToDatabase();

  const project = await Project.findOne({ _id: id, userId: user._id }).lean();
  if (!project) notFound();
  const [client, tasks, deliverables, payments, activity] = await Promise.all([
    Client.findOne({ _id: project.clientId, userId: user._id }).select("name").lean(),
    Task.find({ projectId: project._id, userId: user._id }).sort({ deadline: 1 }).lean(),
    Deliverable.find({ projectId: project._id, userId: user._id }).sort({ updatedAt: -1 }).lean(),
    Payment.find({ projectId: project._id, userId: user._id }).sort({ paymentDate: -1 }).lean(),
    Activity.find({ projectId: project._id, userId: user._id }).sort({ createdAt: -1 }).limit(20).lean(),
  ]);
  const completedTasks = tasks.filter((task) => task.status === "Completed").length;
  const progress = calculateProgress(tasks.length, completedTasks);
  const received = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

  return (
    <div className="space-y-6">
      <Link href="/dashboard/projects" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-violet-700"><ArrowLeft size={16} /> Back to projects</Link>
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><p className="text-sm font-semibold text-violet-700">{client?.name ?? "Client"}</p><h1 className="mt-1 text-3xl font-bold text-slate-900">{project.title}</h1><p className="mt-2 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-slate-500">{project.description || "No project description yet."}</p></div>
          <span className="rounded-full bg-violet-50 px-3 py-1.5 text-sm font-semibold text-violet-700">{project.status}</span>
        </div>
        <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <Metric label="Agreed amount" value={currency.format(project.agreedAmount)} />
          <Metric label="Deadline" value={formatDateOnly(project.deadline)} />
          <Metric label="Priority" value={project.priority} />
          <Metric label="Task progress" value={`${progress}% (${completedTasks}/${tasks.length})`} />
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-violet-500" style={{ width: `${progress}%` }} /></div>
      </section>

      <nav className="flex gap-2 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 text-sm">
        <Tab href="#overview">Overview</Tab><Tab href="#tasks">Tasks & Milestones</Tab><Tab href="#deliverables">Deliverables</Tab><Tab href="#payments">Payments</Tab><Tab href="#activity">Activity</Tab>
      </nav>

      <section id="overview" className="grid scroll-mt-24 gap-4 sm:grid-cols-3">
        <MetricCard icon={<CheckSquare size={18} />} label="Tasks complete" value={`${completedTasks} / ${tasks.length}`} />
        <MetricCard icon={<Files size={18} />} label="Deliverables" value={String(deliverables.length)} />
        <MetricCard icon={<CreditCard size={18} />} label="Payments received" value={currency.format(received)} />
      </section>

      <section id="tasks" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between"><h2 className="font-semibold text-slate-900">Tasks & Milestones</h2><Link href="/dashboard/tasks" className="text-sm font-semibold text-violet-700">Manage tasks</Link></div>
        {tasks.length ? <div className="mt-4 divide-y divide-slate-100">{tasks.map((task) => <div key={String(task._id)} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span>{task.isMilestone ? "◆ " : ""}{task.title}</span><span className="text-slate-500">{task.status} · Due {formatDateOnly(task.deadline)}</span></div>)}</div> : <p className="mt-3 text-sm text-slate-500">No tasks yet. Add tasks to track this project’s progress.</p>}
      </section>

      <section id="deliverables" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between"><h2 className="font-semibold text-slate-900">Deliverables</h2><Link href="/dashboard/deliverables" className="text-sm font-semibold text-violet-700">Manage deliverables</Link></div>
        {deliverables.length ? <div className="mt-4 divide-y divide-slate-100">{deliverables.map((item) => <div key={String(item._id)} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span>{item.title}</span><span className="text-slate-500">{item.status}</span></div>)}</div> : <p className="mt-3 text-sm text-slate-500">No deliverables have been added.</p>}
      </section>

      <section id="payments" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between"><h2 className="font-semibold text-slate-900">Payments</h2><Link href="/dashboard/payments" className="text-sm font-semibold text-violet-700">Manage payments</Link></div>
        <p className="mt-3 text-sm text-slate-600">Received: {currency.format(received)} · Outstanding: {currency.format(calculateOutstanding(project.agreedAmount, received))}</p>
        {payments.map((payment) => <div key={String(payment._id)} className="flex justify-between gap-2 border-t border-slate-100 py-3 text-sm"><span>{payment.paymentType} · {payment.paymentMethod}</span><span>{currency.format(payment.amount)}</span></div>)}
      </section>

      <section id="activity" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-900">Activity</h2>
        {activity.length ? <div className="mt-4 divide-y divide-slate-100">{activity.map((entry) => <div key={String(entry._id)} className="py-3"><p className="text-sm font-medium text-slate-800">{entry.description}</p><p className="mt-1 flex items-center gap-1 text-xs text-slate-400"><CalendarDays size={13} />{new Date(entry.createdAt).toLocaleString()}</p></div>)}</div> : <p className="mt-3 text-sm text-slate-500">Project updates will appear here.</p>}
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div><p className="text-xs uppercase tracking-wide text-slate-400">{label}</p><p className="mt-1 font-semibold text-slate-900">{value}</p></div>;
}
function MetricCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2 text-violet-700">{icon}<span className="text-xs uppercase tracking-wide text-slate-500">{label}</span></div><p className="mt-3 text-xl font-bold text-slate-900">{value}</p></div>;
}
function Tab({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} className="shrink-0 rounded-lg px-3 py-2 font-medium text-slate-500 hover:bg-violet-50 hover:text-violet-700">{children}</a>;
}

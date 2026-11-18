import Link from "next/link";
import { notFound } from "next/navigation";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { formatDateOnly } from "@/lib/dates";
import Client from "@/models/Client";
import Payment from "@/models/Payment";
import Project from "@/models/Project";
import { redirect } from "next/navigation";
import { ArrowLeft, BriefcaseBusiness, CreditCard, Mail } from "lucide-react";

export default async function ClientProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  await connectToDatabase();

  const { id } = await params;
  const client = await Client.findOne({ _id: id, userId: user._id }).lean();
  if (!client) notFound();

  const [projects, payments] = await Promise.all([
    Project.find({ clientId: client._id, userId: user._id }).sort({ deadline: 1 }).lean(),
    Payment.find({ clientId: client._id, userId: user._id }).populate("projectId", "title").sort({ paymentDate: -1 }).lean(),
  ]);
  const paidTotal = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

  return (
    <div className="space-y-6">
      <Link href="/dashboard/clients" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-violet-700"><ArrowLeft size={16} /> Back to clients</Link>
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h1 className="text-3xl font-bold text-slate-900">{client.name}</h1>
        {client.companyName && <p className="mt-1 text-slate-500">{client.companyName}</p>}
        <a href={`mailto:${client.email}`} className="mt-4 inline-flex items-center gap-2 text-sm text-violet-700"><Mail size={16} />{client.email}</a>
        {client.phone && <p className="mt-2 text-sm text-slate-500">{client.phone}</p>}
        {client.address && <p className="mt-2 text-sm text-slate-500">{client.address}</p>}
        {client.notes && <p className="mt-4 max-w-2xl whitespace-pre-wrap text-sm leading-6 text-slate-600">{client.notes}</p>}
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Total projects" value={String(projects.length)} icon={<BriefcaseBusiness size={18} />} />
        <Stat label="Completed projects" value={String(projects.filter((project) => project.status === "Completed").length)} icon={<BriefcaseBusiness size={18} />} />
        <Stat label="Total payments" value={currency.format(paidTotal)} icon={<CreditCard size={18} />} />
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-900">Projects</h2>
        {projects.length ? (
          <div className="mt-4 divide-y divide-slate-100">
            {projects.map((project) => <Link key={String(project._id)} href={`/dashboard/projects/${project._id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm hover:text-violet-700"><span className="font-medium">{project.title}</span><span className="text-slate-500">{project.status} · Due {formatDateOnly(project.deadline)}</span></Link>)}
          </div>
        ) : <p className="mt-3 text-sm text-slate-500">No projects for this client yet.</p>}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-900">Payment history</h2>
        {payments.length ? (
          <div className="mt-4 divide-y divide-slate-100">
            {payments.map((payment) => (
              <div key={String(payment._id)} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <span>{(payment.projectId as { title?: string } | null)?.title ?? "Project"}</span>
                <span className="text-slate-500">{formatDateOnly(payment.paymentDate)} · {currency.format(payment.amount)}</span>
              </div>
            ))}
          </div>
        ) : <p className="mt-3 text-sm text-slate-500">No payments have been recorded.</p>}
      </section>
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2 text-violet-700">{icon}<span className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</span></div><p className="mt-3 text-2xl font-bold text-slate-900">{value}</p></div>;
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, FileBarChart2 } from "lucide-react";

type ClientOption = { _id: string; name: string };
type ProjectOption = { _id: string; title: string; clientId: string; status: string };
type ReportProject = {
  _id: string;
  title: string;
  status: string;
  deadline: string;
  agreedAmount: number;
  received: number;
  outstanding: number;
  clientId: { name: string } | null;
};
type ReportPayment = {
  _id: string;
  paymentDate: string;
  amount: number;
  paymentType: string;
  paymentMethod: string;
  projectId: { title: string } | null;
  clientId: { name: string } | null;
};
type ReportData = {
  clients: ClientOption[];
  projectOptions: ProjectOption[];
  projects: ReportProject[];
  payments: ReportPayment[];
  totals: { projectCount: number; received: number; outstanding: number; tasksCompleted: number };
};

const emptyData: ReportData = {
  clients: [], projectOptions: [], projects: [], payments: [],
  totals: { projectCount: 0, received: 0, outstanding: 0, tasksCompleted: 0 },
};

export default function ReportView() {
  const [data, setData] = useState(emptyData);
  const [clientId, setClientId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState("");

  const loadReport = useCallback(async () => {
    const query = new URLSearchParams();
    if (clientId) query.set("clientId", clientId);
    if (projectId) query.set("projectId", projectId);
    if (status) query.set("status", status);
    if (from) query.set("from", from);
    if (to) query.set("to", to);
    const response = await fetch(`/api/reports?${query}`);
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not load reports.");
    setData(result);
    setError("");
  }, [clientId, projectId, status, from, to]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadReport().catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Could not load reports."));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadReport]);

  function downloadCsv() {
    const protectCell = (value: string | number) => {
      const text = String(value).replaceAll('"', '""');
      return `"${/^[=+\-@]/.test(text) ? `'${text}` : text}"`;
    };
    const rows = [
      ["Record", "Name", "Client", "Status or Type", "Date", "Agreed amount", "Received", "Outstanding"],
      ...data.projects.map((project) => [
        "Project",
        project.title,
        project.clientId?.name ?? "",
        project.status,
        new Date(project.deadline).toLocaleDateString(),
        project.agreedAmount,
        project.received,
        project.outstanding,
      ]),
      ...data.payments.map((payment) => [
        "Payment",
        payment.projectId?.title ?? "",
        payment.clientId?.name ?? "",
        `${payment.paymentType} / ${payment.paymentMethod}`,
        new Date(payment.paymentDate).toLocaleDateString(),
        "",
        payment.amount,
        "",
      ]),
    ];
    const csv = rows.map((row) => row.map(protectCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "prolance-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const filteredProjects = data.projectOptions.filter((project) => !clientId || project.clientId === clientId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-sm font-semibold text-violet-700">Your business at a glance</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Reports</h1><p className="mt-2 text-sm text-slate-500">Filter real project and payment records. No sample values.</p></div>
        <button onClick={downloadCsv} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Download size={16} /> Export CSV</button>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Filter label="Client"><select value={clientId} onChange={(event) => { setClientId(event.target.value); setProjectId(""); }} className="filter-control"><option value="">All clients</option>{data.clients.map((client) => <option key={client._id} value={client._id}>{client.name}</option>)}</select></Filter>
        <Filter label="Project"><select value={projectId} onChange={(event) => setProjectId(event.target.value)} className="filter-control"><option value="">All projects</option>{filteredProjects.map((project) => <option key={project._id} value={project._id}>{project.title}</option>)}</select></Filter>
        <Filter label="Project status"><select value={status} onChange={(event) => setStatus(event.target.value)} className="filter-control"><option value="">All statuses</option>{["Planning", "In Progress", "On Hold", "Completed", "Cancelled"].map((item) => <option key={item}>{item}</option>)}</select></Filter>
        <Filter label="From"><input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="filter-control" /></Filter>
        <Filter label="To"><input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="filter-control" /></Filter>
      </section>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Summary title="Projects in report" value={String(data.totals.projectCount)} />
        <Summary title="Recorded earnings" value={currency.format(data.totals.received)} />
        <Summary title="Outstanding balances" value={currency.format(data.totals.outstanding)} />
        <Summary title="Completed tasks" value={String(data.totals.tasksCompleted)} />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-900">Project summary</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[750px] text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-400"><tr><th className="p-3">Project</th><th className="p-3">Client</th><th className="p-3">Status</th><th className="p-3">Deadline</th><th className="p-3 text-right">Agreed</th><th className="p-3 text-right">Received</th><th className="p-3 text-right">Due</th></tr></thead>
            <tbody>{data.projects.map((project) => <tr key={project._id} className="border-b border-slate-100 last:border-0"><td className="p-3 font-medium text-slate-800">{project.title}</td><td className="p-3 text-slate-500">{project.clientId?.name ?? "Client"}</td><td className="p-3 text-slate-600">{project.status}</td><td className="p-3 text-slate-500">{new Date(project.deadline).toLocaleDateString()}</td><td className="p-3 text-right">{currency.format(project.agreedAmount)}</td><td className="p-3 text-right">{currency.format(project.received)}</td><td className="p-3 text-right">{currency.format(project.outstanding)}</td></tr>)}</tbody>
          </table>
          {data.projects.length === 0 && <Empty text="No projects match your filters." />}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-900">Payment records</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-400"><tr><th className="p-3">Date</th><th className="p-3">Client</th><th className="p-3">Project</th><th className="p-3">Type</th><th className="p-3 text-right">Amount</th></tr></thead>
            <tbody>{data.payments.map((payment) => <tr key={payment._id} className="border-b border-slate-100 last:border-0"><td className="p-3 text-slate-500">{new Date(payment.paymentDate).toLocaleDateString()}</td><td className="p-3">{payment.clientId?.name ?? "Client"}</td><td className="p-3">{payment.projectId?.title ?? "Project"}</td><td className="p-3 text-slate-500">{payment.paymentType}</td><td className="p-3 text-right font-semibold">{currency.format(payment.amount)}</td></tr>)}</tbody>
          </table>
          {data.payments.length === 0 && <Empty text="No payments match your filters." />}
        </div>
      </section>
    </div>
  );
}

function Filter({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-xs font-medium text-slate-500">{label}{children}</label>;
}
function Summary({ title, value }: { title: string; value: string }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs uppercase tracking-wide text-slate-500">{title}</p><p className="mt-2 text-xl font-bold text-slate-900">{value}</p></div>;
}
function Empty({ text }: { text: string }) {
  return <div className="py-8 text-center text-sm text-slate-400"><FileBarChart2 className="mx-auto mb-2" size={22} />{text}</div>;
}

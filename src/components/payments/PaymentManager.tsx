"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CreditCard, IndianRupee, Plus, Trash2 } from "lucide-react";
import { getLocalDateInputValue } from "@/lib/dates";

type ProjectOption = { _id: string; title: string; clientId: { _id: string; name: string }; agreedAmount: number; received: number };
type PaymentRecord = {
  _id: string;
  projectId: { _id: string; title: string; agreedAmount: number } | null;
  clientId: { _id: string; name: string; companyName: string } | null;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  paymentType: string;
  transactionReference: string;
  notes: string;
};
type PaymentForm = {
  projectId: string;
  amount: string;
  paymentDate: string;
  paymentMethod: string;
  paymentType: string;
  transactionReference: string;
  notes: string;
};

const methods = ["Bank Transfer", "UPI", "Cash", "Other"];
const types = ["Advance", "Milestone Payment", "Final Payment", "Other"];
const emptyForm = {
  projectId: "", amount: "", paymentDate: getLocalDateInputValue(),
  paymentMethod: "Bank Transfer", paymentType: "Advance", transactionReference: "", notes: "",
};

export default function PaymentManager() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [projectFilter, setProjectFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [total, setTotal] = useState(0);
  const [form, setForm] = useState<PaymentForm | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    const query = new URLSearchParams();
    if (projectFilter) query.set("projectId", projectFilter);
    if (clientFilter) query.set("clientId", clientFilter);
    if (from) query.set("from", from);
    if (to) query.set("to", to);
    const [paymentResponse, projectResponse] = await Promise.all([
      fetch(`/api/payments?${query}`),
      fetch("/api/projects?sort=deadline"),
    ]);
    const [paymentData, projectData] = await Promise.all([paymentResponse.json(), projectResponse.json()]);
    if (!paymentResponse.ok) throw new Error(paymentData.error || "Could not load payments.");
    if (!projectResponse.ok) throw new Error(projectData.error || "Could not load projects.");
    setPayments(paymentData.payments);
    setTotal(paymentData.total);
    setProjects(projectData.projects);
  }, [projectFilter, clientFilter, from, to]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadData().catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Could not load payment records."));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const selectedProject = projects.find((project) => project._id === form?.projectId);
  const balance = selectedProject ? Math.max(0, selectedProject.agreedAmount - selectedProject.received) : 0;
  const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
  const clients = Array.from(
    new Map(projects.map((project) => [project.clientId?._id, project.clientId?.name])).entries(),
  ).filter(([id, name]) => id && name);

  function openForm() {
    setError("");
    setForm({ ...emptyForm, projectId: projects.find((project) => project.agreedAmount > project.received)?._id ?? "" });
  }

  async function savePayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, amount: Number(form.amount) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not record this payment.");
      setForm(null);
      await loadData();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not record this payment.");
    } finally {
      setBusy(false);
    }
  }

  async function deletePayment(payment: PaymentRecord) {
    if (!window.confirm(`Remove this ${currency.format(payment.amount)} payment record?`)) return;
    setError("");
    try {
      const response = await fetch(`/api/payments/${payment._id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not remove this payment.");
      await loadData();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not remove this payment.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-sm font-semibold text-violet-700">Manual records only</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Payments</h1><p className="mt-2 text-sm text-slate-500">Record payments you have received. Prolance does not process payments.</p></div>
        <button onClick={openForm} disabled={!projects.some((project) => project.agreedAmount > project.received)} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"><Plus size={17} /> Record payment</button>
      </div>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2 text-emerald-700"><IndianRupee size={18} /><span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Payments in this view</span></div><p className="mt-3 text-2xl font-bold text-slate-900">{currency.format(total)}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2 text-violet-700"><CreditCard size={18} /><span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Outstanding across projects</span></div><p className="mt-3 text-2xl font-bold text-slate-900">{currency.format(projects.reduce((sum, project) => sum + Math.max(0, project.agreedAmount - project.received), 0))}</p></div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <select value={clientFilter} onChange={(event) => setClientFilter(event.target.value)} aria-label="Filter by client" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">All clients</option>{clients.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
        <select value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)} aria-label="Filter by project" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">All projects</option>{projects.map((project) => <option key={project._id} value={project._id}>{project.title}</option>)}</select>
        <label className="text-xs text-slate-500">From<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm" /></label>
        <label className="text-xs text-slate-500">To<input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm" /></label>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-400"><tr><th className="p-4">Date</th><th className="p-4">Client</th><th className="p-4">Project</th><th className="p-4">Type / Method</th><th className="p-4">Reference</th><th className="p-4 text-right">Amount</th><th className="p-4">Action</th></tr></thead>
          <tbody>{payments.map((payment) => (
            <tr key={payment._id} className="border-b border-slate-100 last:border-0">
              <td className="p-4 text-slate-600">{new Date(payment.paymentDate).toLocaleDateString()}</td>
              <td className="p-4 font-medium text-slate-800">{payment.clientId?.name ?? "Client"}</td>
              <td className="p-4 text-slate-600">{payment.projectId?.title ?? "Project"}</td>
              <td className="p-4"><span className="block text-slate-700">{payment.paymentType}</span><span className="text-xs text-slate-400">{payment.paymentMethod}</span></td>
              <td className="p-4 text-slate-500">{payment.transactionReference || "—"}</td>
              <td className="p-4 text-right font-semibold text-slate-800">{currency.format(payment.amount)}</td>
              <td className="p-4"><button onClick={() => deletePayment(payment)} aria-label="Remove payment record" className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button></td>
            </tr>
          ))}</tbody>
        </table>
        {payments.length === 0 && <div className="p-10 text-center"><CreditCard className="mx-auto text-slate-400" size={27} /><p className="mt-3 font-semibold text-slate-800">No payment records found</p><p className="mt-1 text-sm text-slate-500">Payment records update only when you add a manual record.</p></div>}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-900">Project balances</h2>
        <div className="mt-3 divide-y divide-slate-100">{projects.map((project) => <div key={project._id} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span>{project.title} <span className="text-slate-400">· {project.clientId?.name}</span></span><span className="text-slate-600">{currency.format(project.received)} received / {currency.format(project.agreedAmount)} agreed · {currency.format(Math.max(0, project.agreedAmount - project.received))} due</span></div>)}</div>
      </section>

      {form && (
        <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setForm(null); }}>
          <form onSubmit={savePayment} className="my-auto w-full max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div><h2 className="text-xl font-bold text-slate-900">Record a payment</h2><p className="mt-1 text-sm text-slate-500">This records a payment already received; it does not charge the client.</p></div>
            <label className="block text-sm font-medium text-slate-700">Project<select required value={form.projectId} onChange={(event) => setForm({ ...form, projectId: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3"><option value="">Choose project</option>{projects.map((project) => <option key={project._id} value={project._id} disabled={project.agreedAmount <= project.received}>{project.title} · due {currency.format(Math.max(0, project.agreedAmount - project.received))}</option>)}</select></label>
            {selectedProject && <p className="rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-800">Outstanding balance: {currency.format(balance)}</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">Amount (₹)<input required type="number" min="0.01" max={balance} step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 px-3" /></label>
              <label className="block text-sm font-medium text-slate-700">Date<input required type="date" value={form.paymentDate} onChange={(event) => setForm({ ...form, paymentDate: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 px-3" /></label>
              <label className="block text-sm font-medium text-slate-700">Payment method<select value={form.paymentMethod} onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3">{methods.map((method) => <option key={method}>{method}</option>)}</select></label>
              <label className="block text-sm font-medium text-slate-700">Payment type<select value={form.paymentType} onChange={(event) => setForm({ ...form, paymentType: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3">{types.map((type) => <option key={type}>{type}</option>)}</select></label>
            </div>
            <label className="block text-sm font-medium text-slate-700">Transaction reference<input maxLength={200} value={form.transactionReference} onChange={(event) => setForm({ ...form, transactionReference: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 px-3" /></label>
            <label className="block text-sm font-medium text-slate-700">Notes<textarea maxLength={1000} rows={2} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 p-3" /></label>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setForm(null)} className="rounded-xl px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">Cancel</button><button type="submit" disabled={busy || !selectedProject || Number(form.amount) > balance} className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60">{busy ? "Recording..." : "Record payment"}</button></div>
          </form>
        </div>
      )}
    </div>
  );
}

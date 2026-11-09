"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Building2, Mail, Pencil, Plus, Search, Trash2, Users } from "lucide-react";

type Client = {
  _id: string;
  name: string;
  email: string;
  companyName: string;
  phone: string;
  projectCount: number;
  completedProjects: number;
  totalPaid: number;
};

const blankClient = { name: "", email: "", companyName: "", phone: "", website: "", address: "", notes: "" };

export default function ClientManager() {
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [form, setForm] = useState<typeof blankClient | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadClients = useCallback(async () => {
    const query = new URLSearchParams({ search, sort });
    const response = await fetch(`/api/clients?${query}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load clients.");
    setClients(data.clients);
  }, [search, sort]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadClients().catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Could not load clients."));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadClients]);

  function openForm(client?: Client) {
    setError("");
    setEditingId(client?._id ?? null);
    setForm(
      client
        ? { ...blankClient, ...client }
        : { ...blankClient },
    );
  }

  async function saveClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    setError("");

    try {
      const response = await fetch(editingId ? `/api/clients/${editingId}` : "/api/clients", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save this client.");
      setForm(null);
      await loadClients();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this client.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteClient(client: Client) {
    if (!window.confirm(`Delete ${client.name}? This cannot be undone.`)) return;
    setError("");
    try {
      const response = await fetch(`/api/clients/${client._id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete this client.");
      await loadClients();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete this client.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-violet-700">Relationships</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Clients</h1>
          <p className="mt-2 text-sm text-slate-500">Keep client contact details and work history together.</p>
        </div>
        <button onClick={() => openForm()} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white hover:bg-violet-700">
          <Plus size={17} /> Add client
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email, or company" className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none focus:border-violet-400" />
        </label>
        <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort clients" className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700">
          <option value="newest">Recently added</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {clients.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Users className="mx-auto text-slate-400" size={28} />
          <p className="mt-3 font-semibold text-slate-800">{search ? "No clients found" : "No clients yet"}</p>
          <p className="mt-1 text-sm text-slate-500">{search ? "Try a different search." : "Add your first client to get started."}</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {clients.map((client) => (
            <article key={client._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <Link href={`/dashboard/clients/${client._id}`} className="min-w-0">
                  <h2 className="truncate font-semibold text-slate-900 hover:text-violet-700">{client.name}</h2>
                  {client.companyName && <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-slate-500"><Building2 size={14} />{client.companyName}</p>}
                </Link>
                <div className="flex gap-1">
                  <button onClick={() => openForm(client)} aria-label={`Edit ${client.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-violet-700"><Pencil size={15} /></button>
                  <button onClick={() => deleteClient(client)} aria-label={`Delete ${client.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>
                </div>
              </div>
              <a href={`mailto:${client.email}`} className="mt-4 flex items-center gap-2 text-sm text-slate-600 hover:text-violet-700"><Mail size={15} />{client.email}</a>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                <span>{client.projectCount} projects · {client.completedProjects} completed</span>
                <span>{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(client.totalPaid)}</span>
              </div>
            </article>
          ))}
        </div>
      )}

      {form && (
        <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setForm(null); }}>
          <form onSubmit={saveClient} className="my-auto w-full max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{editingId ? "Edit client" : "Add client"}</h2>
              <p className="mt-1 text-sm text-slate-500">Contact information is kept private to your account.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name" name="name" required value={form.name} onChange={(value) => setForm({ ...form, name: value })} />
              <Field label="Email" name="email" type="email" required value={form.email} onChange={(value) => setForm({ ...form, email: value })} />
              <Field label="Company" name="companyName" value={form.companyName} onChange={(value) => setForm({ ...form, companyName: value })} />
              <Field label="Phone" name="phone" value={form.phone} onChange={(value) => setForm({ ...form, phone: value })} />
              <Field label="Website" name="website" value={form.website} onChange={(value) => setForm({ ...form, website: value })} />
              <Field label="Address" name="address" value={form.address} onChange={(value) => setForm({ ...form, address: value })} />
            </div>
            <label className="block text-sm font-medium text-slate-700">Notes<textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} rows={3} maxLength={2000} className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-violet-400" /></label>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setForm(null)} className="rounded-xl px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
              <button type="submit" disabled={busy} className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60">{busy ? "Saving..." : "Save client"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  name,
  value,
  onChange,
  type = "text",
  required = false,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <input name={name} type={type} required={required} value={value} onChange={(event) => onChange(event.target.value)} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-400" />
    </label>
  );
}

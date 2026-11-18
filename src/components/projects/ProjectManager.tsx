"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { BriefcaseBusiness, CalendarDays, LayoutGrid, List, Plus, Search, Trash2 } from "lucide-react";
import { getLocalDateInputValue } from "@/lib/dates";

type ClientOption = { _id: string; name: string };
type Project = {
  _id: string;
  title: string;
  description: string;
  clientId: ClientOption;
  budget: number;
  agreedAmount: number;
  startDate: string;
  deadline: string;
  priority: string;
  status: string;
  progress: number;
  received: number;
  taskCount: number;
};

const statuses = ["Planning", "In Progress", "On Hold", "Completed", "Cancelled"];
const priorities = ["Low", "Medium", "High"];
const blankProject = {
  title: "", description: "", clientId: "", budget: "0", agreedAmount: "0",
  startDate: getLocalDateInputValue(), deadline: "", priority: "Medium", status: "Planning",
};

export default function ProjectManager() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [sort, setSort] = useState("deadline");
  const [view, setView] = useState<"cards" | "list">("cards");
  const [form, setForm] = useState<typeof blankProject | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadProjects = useCallback(async () => {
    const query = new URLSearchParams({ search, sort });
    if (statusFilter) query.set("status", statusFilter);
    if (priorityFilter) query.set("priority", priorityFilter);
    const response = await fetch(`/api/projects?${query}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load projects.");
    setProjects(data.projects);
  }, [search, statusFilter, priorityFilter, sort]);

  const loadClients = useCallback(async () => {
    const response = await fetch("/api/clients?sort=name");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load clients.");
    setClients(data.clients.map((client: ClientOption) => ({ _id: client._id, name: client.name })));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      Promise.all([loadProjects(), loadClients()]).catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Could not load projects."));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadProjects, loadClients]);

  function openForm(project?: Project) {
    setError("");
    setEditingId(project?._id ?? null);
    setForm(project ? {
      title: project.title,
      description: project.description,
      clientId: project.clientId._id,
      budget: String(project.budget),
      agreedAmount: String(project.agreedAmount),
      startDate: new Date(project.startDate).toISOString().slice(0, 10),
      deadline: new Date(project.deadline).toISOString().slice(0, 10),
      priority: project.priority,
      status: project.status,
    } : { ...blankProject, deadline: getLocalDateInputValue(), clientId: clients[0]?._id ?? "" });
  }

  async function saveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(editingId ? `/api/projects/${editingId}` : "/api/projects", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          budget: Number(form.budget),
          agreedAmount: Number(form.agreedAmount),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save this project.");
      setForm(null);
      await loadProjects();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this project.");
    } finally {
      setBusy(false);
    }
  }

  async function updateStatus(projectId: string, nextStatus: string) {
    setError("");
    try {
      const response = await fetch(`/api/projects/${projectId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update status.");
      await loadProjects();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Could not update status.");
    }
  }

  async function deleteProject(project: Project) {
    if (!window.confirm(`Delete "${project.title}"? This cannot be undone.`)) return;
    setError("");
    try {
      const response = await fetch(`/api/projects/${project._id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete the project.");
      await loadProjects();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete the project.");
    }
  }

  const formatter = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-violet-700">Your work</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Projects</h1>
          <p className="mt-2 text-sm text-slate-500">Track client work, budgets, deadlines, and task progress.</p>
        </div>
        <button onClick={() => openForm()} disabled={!clients.length} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50">
          <Plus size={17} /> New project
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto_auto]">
        <label className="relative">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search projects" className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none focus:border-violet-400" />
        </label>
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">All statuses</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select>
        <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)} aria-label="Filter by priority" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">All priorities</option>{priorities.map((priority) => <option key={priority}>{priority}</option>)}</select>
        <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort projects" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="deadline">Deadline</option><option value="budget">Budget</option><option value="created">Recently added</option></select>
        <div className="flex rounded-xl border border-slate-200 bg-white p-1">
          <button onClick={() => setView("cards")} aria-label="Card view" aria-pressed={view === "cards"} className={`rounded-lg px-2 ${view === "cards" ? "bg-violet-100 text-violet-700" : "text-slate-500"}`}><LayoutGrid size={17} /></button>
          <button onClick={() => setView("list")} aria-label="List view" aria-pressed={view === "list"} className={`rounded-lg px-2 ${view === "list" ? "bg-violet-100 text-violet-700" : "text-slate-500"}`}><List size={17} /></button>
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {!clients.length && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Add a client before creating a project.</p>}

      {projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <BriefcaseBusiness className="mx-auto text-slate-400" size={28} />
          <p className="mt-3 font-semibold text-slate-800">{search || statusFilter || priorityFilter ? "No projects match these filters" : "No projects yet"}</p>
          <p className="mt-1 text-sm text-slate-500">Create a project to plan deadlines and track its budget.</p>
        </div>
      ) : (
        <div className={view === "cards" ? "grid gap-4 md:grid-cols-2 xl:grid-cols-3" : "space-y-3"}>
          {projects.map((project) => (
            <article key={project._id} className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${view === "list" ? "flex flex-col gap-4 md:flex-row md:items-center md:justify-between" : ""}`}>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/dashboard/projects/${project._id}`} className="truncate font-semibold text-slate-900 hover:text-violet-700">{project.title}</Link>
                    <p className="mt-1 text-sm text-slate-500">{project.clientId?.name ?? "Client"}</p>
                  </div>
                  <button onClick={() => deleteProject(project)} aria-label={`Delete ${project.title}`} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
                </div>
                {view === "cards" && (
                  <>
                    <div className="mt-4 flex flex-wrap gap-2 text-xs">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">{project.priority} priority</span>
                      <span className="rounded-full bg-violet-50 px-2.5 py-1 text-violet-700">{project.taskCount} tasks</span>
                    </div>
                    <Progress value={project.progress} />
                  </>
                )}
              </div>
              <div className={`flex flex-wrap items-center gap-3 ${view === "cards" ? "mt-4 border-t border-slate-100 pt-4" : ""}`}>
                <select value={project.status} onChange={(event) => updateStatus(project._id, event.target.value)} aria-label={`Status for ${project.title}`} className="h-9 max-w-36 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700">{statuses.map((status) => <option key={status}>{status}</option>)}</select>
                <span className="text-sm font-semibold text-slate-800">{formatter.format(project.agreedAmount)}</span>
                <span className="flex items-center gap-1 text-xs text-slate-500"><CalendarDays size={14} />{new Date(project.deadline).toLocaleDateString()}</span>
                <Link href={`/dashboard/projects/${project._id}`} className="text-sm font-semibold text-violet-700 hover:text-violet-900">Details</Link>
                <button onClick={() => openForm(project)} className="text-sm text-slate-500 hover:text-violet-700">Edit</button>
              </div>
            </article>
          ))}
        </div>
      )}

      {form && (
        <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setForm(null); }}>
          <form onSubmit={saveProject} className="my-auto w-full max-w-2xl space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div><h2 className="text-xl font-bold text-slate-900">{editingId ? "Edit project" : "Create project"}</h2><p className="mt-1 text-sm text-slate-500">Project progress is calculated from its completed tasks.</p></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Project title" value={form.title} onChange={(value) => setForm({ ...form, title: value })} required />
              <label className="block text-sm font-medium text-slate-700">Client<select required value={form.clientId} onChange={(event) => setForm({ ...form, clientId: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3"><option value="">Choose client</option>{clients.map((client) => <option key={client._id} value={client._id}>{client.name}</option>)}</select></label>
              <Field label="Budget (₹)" type="number" min="0" step="0.01" value={form.budget} onChange={(value) => setForm({ ...form, budget: value })} required />
              <Field label="Agreed amount (₹)" type="number" min="0" step="0.01" value={form.agreedAmount} onChange={(value) => setForm({ ...form, agreedAmount: value })} required />
              <Field label="Start date" type="date" value={form.startDate} onChange={(value) => setForm({ ...form, startDate: value })} required />
              <Field label="Deadline" type="date" value={form.deadline} onChange={(value) => setForm({ ...form, deadline: value })} required />
              <label className="block text-sm font-medium text-slate-700">Priority<select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3">{priorities.map((priority) => <option key={priority}>{priority}</option>)}</select></label>
              <label className="block text-sm font-medium text-slate-700">Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3">{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
            </div>
            <label className="block text-sm font-medium text-slate-700">Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength={3000} rows={3} className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-violet-400" /></label>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setForm(null)} className="rounded-xl px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">Cancel</button><button type="submit" disabled={busy} className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60">{busy ? "Saving..." : "Save project"}</button></div>
          </form>
        </div>
      )}
    </div>
  );
}

function Progress({ value }: { value: number }) {
  return <div className="mt-4"><div className="mb-1.5 flex justify-between text-xs text-slate-500"><span>Task progress</span><span>{value}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-violet-500 transition-all" style={{ width: `${value}%` }} /></div></div>;
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  min,
  step,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  min?: string;
  step?: string;
}) {
  return <label className="block text-sm font-medium text-slate-700">{label}<input type={type} required={required} min={min} step={step} value={value} onChange={(event) => onChange(event.target.value)} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-violet-400" /></label>;
}

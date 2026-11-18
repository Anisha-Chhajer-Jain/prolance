"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ExternalLink, Files, Plus, Trash2, Upload } from "lucide-react";

type ProjectOption = { _id: string; title: string };
type Deliverable = {
  _id: string;
  title: string;
  description: string;
  projectId: ProjectOption;
  submissionDate: string | null;
  fileUrl: string;
  status: string;
  history: { status: string; changedAt: string }[];
};
type DeliverableForm = {
  title: string;
  description: string;
  projectId: string;
  submissionDate: string;
  fileUrl: string;
  status: string;
};

const statuses = ["Pending", "Submitted", "Approved", "Revision Required"];
const emptyForm = { title: "", description: "", projectId: "", submissionDate: "", fileUrl: "", status: "Pending" };

export default function DeliverableManager() {
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [projectFilter, setProjectFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [form, setForm] = useState<DeliverableForm | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    const query = new URLSearchParams();
    if (projectFilter) query.set("projectId", projectFilter);
    if (statusFilter) query.set("status", statusFilter);
    const [deliverableResponse, projectResponse] = await Promise.all([
      fetch(`/api/deliverables?${query}`),
      fetch("/api/projects?sort=deadline"),
    ]);
    const [deliverableData, projectData] = await Promise.all([deliverableResponse.json(), projectResponse.json()]);
    if (!deliverableResponse.ok) throw new Error(deliverableData.error || "Could not load deliverables.");
    if (!projectResponse.ok) throw new Error(projectData.error || "Could not load projects.");
    setDeliverables(deliverableData.deliverables);
    setProjects(projectData.projects.map((project: ProjectOption) => ({ _id: project._id, title: project.title })));
  }, [projectFilter, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadData().catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Could not load deliverables."));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  function openForm(item?: Deliverable) {
    setError("");
    setSelectedFile(null);
    setEditingId(item?._id ?? null);
    setForm(item ? {
      title: item.title,
      description: item.description,
      projectId: item.projectId._id,
      submissionDate: item.submissionDate ? new Date(item.submissionDate).toISOString().slice(0, 10) : "",
      fileUrl: item.fileUrl,
      status: item.status,
    } : { ...emptyForm, projectId: projects[0]?._id ?? "" });
  }

  async function saveDeliverable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    setError("");
    try {
      let fileUrl = form.fileUrl.trim();
      if (selectedFile) {
        const uploadData = new FormData();
        uploadData.set("file", selectedFile);
        const uploadResponse = await fetch("/api/uploads", { method: "POST", body: uploadData });
        const uploadResult = await uploadResponse.json();
        if (!uploadResponse.ok) throw new Error(uploadResult.error || "Could not upload this file.");
        fileUrl = uploadResult.url;
      }

      const response = await fetch(editingId ? `/api/deliverables/${editingId}` : "/api/deliverables", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, fileUrl, submissionDate: form.submissionDate || null }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save this deliverable.");
      setForm(null);
      setSelectedFile(null);
      await loadData();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this deliverable.");
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(item: Deliverable, status: string) {
    setError("");
    try {
      const response = await fetch(`/api/deliverables/${item._id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update status.");
      await loadData();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Could not update status.");
    }
  }

  async function deleteDeliverable(item: Deliverable) {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    setError("");
    try {
      const response = await fetch(`/api/deliverables/${item._id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete the deliverable.");
      await loadData();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete the deliverable.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-sm font-semibold text-violet-700">Work shared with clients</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Deliverables</h1><p className="mt-2 text-sm text-slate-500">Track submissions, approvals, and requested revisions.</p></div>
        <button onClick={() => openForm()} disabled={!projects.length} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"><Plus size={17} /> Add deliverable</button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <select value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)} aria-label="Filter by project" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">All projects</option>{projects.map((project) => <option key={project._id} value={project._id}>{project.title}</option>)}</select>
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">All statuses</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {!projects.length && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Create a project before adding deliverables.</p>}

      {deliverables.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><Files className="mx-auto text-slate-400" size={28} /><p className="mt-3 font-semibold text-slate-800">No deliverables found</p><p className="mt-1 text-sm text-slate-500">Add a deliverable to track a file or link sent to your client.</p></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {deliverables.map((item) => (
            <article key={item._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="truncate font-semibold text-slate-900">{item.title}</h2><p className="mt-1 text-sm text-slate-500">{item.projectId.title}</p></div><button onClick={() => deleteDeliverable(item)} aria-label={`Delete ${item.title}`} className="text-slate-400 hover:text-red-600"><Trash2 size={16} /></button></div>
              <p className="mt-3 line-clamp-2 text-sm text-slate-600">{item.description || "No description provided."}</p>
              <div className="mt-4 flex items-center justify-between gap-2"><select value={item.status} onChange={(event) => changeStatus(item, event.target.value)} aria-label={`Status for ${item.title}`} className="max-w-40 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs">{statuses.map((status) => <option key={status}>{status}</option>)}</select><button onClick={() => openForm(item)} className="text-sm font-medium text-violet-700">Edit</button></div>
              {item.fileUrl && <a href={item.fileUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm text-violet-700 hover:text-violet-900"><ExternalLink size={14} /> Open file link</a>}
              <div className="mt-4 border-t border-slate-100 pt-3"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Status history</p><div className="mt-2 space-y-1.5">{item.history.map((entry, index) => <p key={`${entry.status}-${entry.changedAt}-${index}`} className="flex justify-between gap-2 text-xs text-slate-500"><span>{entry.status}</span><span>{new Date(entry.changedAt).toLocaleDateString()}</span></p>)}</div></div>
            </article>
          ))}
        </div>
      )}

      {form && (
        <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setForm(null); }}>
          <form onSubmit={saveDeliverable} className="my-auto w-full max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div><h2 className="text-xl font-bold text-slate-900">{editingId ? "Edit deliverable" : "Add deliverable"}</h2><p className="mt-1 text-sm text-slate-500">Paste a share link or upload a file if Cloudinary is configured.</p></div>
            <label className="block text-sm font-medium text-slate-700">Title<input required maxLength={160} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 px-3" /></label>
            <label className="block text-sm font-medium text-slate-700">Project<select required value={form.projectId} onChange={(event) => setForm({ ...form, projectId: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3"><option value="">Choose project</option>{projects.map((project) => <option key={project._id} value={project._id}>{project.title}</option>)}</select></label>
            <div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm font-medium text-slate-700">Submission date<input type="date" value={form.submissionDate} onChange={(event) => setForm({ ...form, submissionDate: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 px-3" /></label><label className="block text-sm font-medium text-slate-700">Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3">{statuses.map((status) => <option key={status}>{status}</option>)}</select></label></div>
            <label className="block text-sm font-medium text-slate-700">File link<input type="url" maxLength={2000} value={form.fileUrl} onChange={(event) => setForm({ ...form, fileUrl: event.target.value })} placeholder="https://..." className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 px-3" /></label>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 p-3 text-sm text-slate-600 hover:bg-slate-50"><Upload size={16} />{selectedFile ? selectedFile.name : "Choose PDF, JPG, PNG, WebP or DOCX (max 10 MB)"}<input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.docx" className="sr-only" onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)} /></label>
            {selectedFile && <div className="flex items-center justify-between gap-2 text-xs text-slate-500"><span>The file uploads only if Cloudinary is configured; use a share link if it is not.</span><button type="button" onClick={() => setSelectedFile(null)} className="shrink-0 font-semibold text-violet-700">Remove file</button></div>}
            <label className="block text-sm font-medium text-slate-700">Description<textarea maxLength={3000} rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm" /></label>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setForm(null)} className="rounded-xl px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">Cancel</button><button type="submit" disabled={busy} className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60">{busy ? "Saving..." : "Save deliverable"}</button></div>
          </form>
        </div>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CalendarClock, CheckCircle2, CircleAlert, LayoutList, Plus, Trash2 } from "lucide-react";
import { getLocalDateInputValue } from "@/lib/dates";

type ProjectOption = { _id: string; title: string };
type TaskItem = {
  _id: string;
  title: string;
  description: string;
  projectId: ProjectOption;
  deadline: string;
  priority: string;
  status: string;
  isMilestone: boolean;
};
type TaskForm = {
  title: string;
  description: string;
  projectId: string;
  deadline: string;
  priority: string;
  status: string;
  isMilestone: boolean;
};

const taskStatuses = ["To Do", "In Progress", "Completed"];
const priorities = ["Low", "Medium", "High"];
const emptyForm: TaskForm = {
  title: "", description: "", projectId: "", deadline: getLocalDateInputValue(),
  priority: "Medium", status: "To Do", isMilestone: false,
};

export default function TaskManager() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [summary, setSummary] = useState({ overdue: 0, dueToday: 0, upcoming: 0, completed: 0 });
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [view, setView] = useState<"list" | "board">("board");
  const [form, setForm] = useState<TaskForm | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadTasks = useCallback(async () => {
    const query = new URLSearchParams();
    if (statusFilter) query.set("status", statusFilter);
    if (priorityFilter) query.set("priority", priorityFilter);
    if (projectFilter) query.set("projectId", projectFilter);
    const response = await fetch(`/api/tasks?${query}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load tasks.");
    setTasks(data.tasks);
    setSummary(data.summary);
  }, [statusFilter, priorityFilter, projectFilter]);

  const loadProjects = useCallback(async () => {
    const response = await fetch("/api/projects?sort=deadline");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load projects.");
    setProjects(data.projects.map((project: ProjectOption) => ({ _id: project._id, title: project.title })));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      Promise.all([loadTasks(), loadProjects()]).catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Could not load tasks."));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadTasks, loadProjects]);

  function openForm(task?: TaskItem) {
    setError("");
    setEditingId(task?._id ?? null);
    setForm(task ? {
      title: task.title,
      description: task.description,
      projectId: task.projectId._id,
      deadline: new Date(task.deadline).toISOString().slice(0, 10),
      priority: task.priority,
      status: task.status,
      isMilestone: task.isMilestone,
    } : { ...emptyForm, projectId: projects[0]?._id ?? "" });
  }

  async function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(editingId ? `/api/tasks/${editingId}` : "/api/tasks", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save this task.");
      setForm(null);
      await loadTasks();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this task.");
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(taskId: string, status: string) {
    setError("");
    try {
      const response = await fetch(`/api/tasks/${taskId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update the task.");
      await loadTasks();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Could not update the task.");
    }
  }

  async function deleteTask(task: TaskItem) {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    setError("");
    try {
      const response = await fetch(`/api/tasks/${task._id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete the task.");
      await loadTasks();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete the task.");
    }
  }

  const today = new Date();
  const filteredTasks = tasks.filter((task) => {
    if (statusFilter && task.status !== statusFilter) return false;
    if (priorityFilter && task.priority !== priorityFilter) return false;
    if (projectFilter && task.projectId._id !== projectFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-sm font-semibold text-violet-700">Plan the work</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Tasks & Milestones</h1><p className="mt-2 text-sm text-slate-500">Move work forward and see project progress update automatically.</p></div>
        <button onClick={() => openForm()} disabled={!projects.length} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"><Plus size={17} /> Add task</button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Summary icon={<CircleAlert size={18} />} label="Overdue" value={summary.overdue} color="text-red-600 bg-red-50" />
        <Summary icon={<CalendarClock size={18} />} label="Due today" value={summary.dueToday} color="text-amber-700 bg-amber-50" />
        <Summary icon={<CalendarClock size={18} />} label="Next 7 days" value={summary.upcoming} color="text-blue-700 bg-blue-50" />
        <Summary icon={<CheckCircle2 size={18} />} label="Completed" value={summary.completed} color="text-emerald-700 bg-emerald-50" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <select value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)} aria-label="Filter by project" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">All projects</option>{projects.map((project) => <option key={project._id} value={project._id}>{project.title}</option>)}</select>
        <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)} aria-label="Filter by priority" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">All priorities</option>{priorities.map((priority) => <option key={priority}>{priority}</option>)}</select>
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">All statuses</option>{taskStatuses.map((status) => <option key={status}>{status}</option>)}</select>
        <div className="ml-auto flex rounded-xl border border-slate-200 bg-white p-1">
          <button onClick={() => setView("board")} aria-label="Kanban board" aria-pressed={view === "board"} className={`rounded-lg px-2 ${view === "board" ? "bg-violet-100 text-violet-700" : "text-slate-500"}`}><LayoutList size={17} /></button>
          <button onClick={() => setView("list")} aria-label="List view" aria-pressed={view === "list"} className={`rounded-lg px-2 text-sm ${view === "list" ? "bg-violet-100 text-violet-700" : "text-slate-500"}`}>List</button>
        </div>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {!projects.length && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Create a project before adding tasks.</p>}

      {view === "board" ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {taskStatuses.map((status) => (
            <section key={status} className="min-w-0 rounded-2xl bg-slate-100/70 p-3">
              <h2 className="flex items-center justify-between px-1 py-2 text-sm font-semibold text-slate-700">{status}<span className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-500">{filteredTasks.filter((task) => task.status === status).length}</span></h2>
              <div className="space-y-3">
                {filteredTasks.filter((task) => task.status === status).map((task) => <TaskCard key={task._id} task={task} today={today} onEdit={() => openForm(task)} onDelete={() => deleteTask(task)} onStatus={(next) => changeStatus(task._id, next)} />)}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-400"><tr><th className="p-4">Task</th><th className="p-4">Project</th><th className="p-4">Deadline</th><th className="p-4">Priority</th><th className="p-4">Status</th><th className="p-4">Actions</th></tr></thead>
            <tbody>{filteredTasks.map((task) => <tr key={task._id} className="border-b border-slate-100 last:border-0"><td className="p-4 font-medium text-slate-800">{task.isMilestone ? "◆ " : ""}{task.title}</td><td className="p-4 text-slate-500">{task.projectId.title}</td><td className="p-4 text-slate-500">{new Date(task.deadline).toLocaleDateString()}</td><td className="p-4">{task.priority}</td><td className="p-4"><select value={task.status} onChange={(event) => changeStatus(task._id, event.target.value)} aria-label={`Status for ${task.title}`} className="rounded-lg border border-slate-200 bg-white px-2 py-1">{taskStatuses.map((status) => <option key={status}>{status}</option>)}</select></td><td className="p-4"><button onClick={() => openForm(task)} className="text-violet-700">Edit</button><button onClick={() => deleteTask(task)} className="ml-3 text-red-600">Delete</button></td></tr>)}</tbody>
          </table>
        </div>
      )}

      {form && (
        <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setForm(null); }}>
          <form onSubmit={saveTask} className="my-auto w-full max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div><h2 className="text-xl font-bold text-slate-900">{editingId ? "Edit task" : "Add a task or milestone"}</h2><p className="mt-1 text-sm text-slate-500">Completed tasks update project progress automatically.</p></div>
            <label className="block text-sm font-medium text-slate-700">Title<input required maxLength={160} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 px-3" /></label>
            <label className="block text-sm font-medium text-slate-700">Project<select required value={form.projectId} onChange={(event) => setForm({ ...form, projectId: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3"><option value="">Choose project</option>{projects.map((project) => <option key={project._id} value={project._id}>{project.title}</option>)}</select></label>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block text-sm font-medium text-slate-700">Deadline<input required type="date" value={form.deadline} onChange={(event) => setForm({ ...form, deadline: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 px-2" /></label>
              <label className="block text-sm font-medium text-slate-700">Priority<select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-2">{priorities.map((priority) => <option key={priority}>{priority}</option>)}</select></label>
              <label className="block text-sm font-medium text-slate-700">Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-2">{taskStatuses.map((status) => <option key={status}>{status}</option>)}</select></label>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={form.isMilestone} onChange={(event) => setForm({ ...form, isMilestone: event.target.checked })} className="size-4 accent-violet-600" />This is a milestone</label>
            <label className="block text-sm font-medium text-slate-700">Description<textarea maxLength={3000} rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm" /></label>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setForm(null)} className="rounded-xl px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">Cancel</button><button type="submit" disabled={busy} className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60">{busy ? "Saving..." : "Save task"}</button></div>
          </form>
        </div>
      )}
    </div>
  );
}

function Summary({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-4"><div className={`flex size-9 items-center justify-center rounded-xl ${color}`}>{icon}</div><p className="mt-3 text-2xl font-bold text-slate-900">{value}</p><p className="text-xs text-slate-500">{label}</p></div>;
}

function TaskCard({ task, today, onEdit, onDelete, onStatus }: { task: TaskItem; today: Date; onEdit: () => void; onDelete: () => void; onStatus: (status: string) => void }) {
  const due = new Date(task.deadline);
  const overdue = task.status !== "Completed" && due < new Date(today.toDateString());
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div><h3 className="text-sm font-semibold text-slate-800">{task.isMilestone && <span className="mr-1 text-violet-600">◆</span>}{task.title}</h3><p className="mt-1 text-xs text-slate-500">{task.projectId.title}</p></div>
        <button onClick={onDelete} aria-label={`Delete ${task.title}`} className="text-slate-400 hover:text-red-600"><Trash2 size={15} /></button>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className={`inline-flex items-center gap-1 ${overdue ? "font-semibold text-red-600" : "text-slate-500"}`}><CalendarClock size={13} />{overdue ? "Overdue · " : "Due "}{due.toLocaleDateString()}</span>
        <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-600">{task.priority}</span>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <button onClick={onEdit} className="text-xs font-medium text-violet-700 hover:text-violet-900">Edit</button>
        <select value={task.status} onChange={(event) => onStatus(event.target.value)} aria-label={`Move ${task.title}`} className="max-w-32 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs">{taskStatuses.map((status) => <option key={status}>{status}</option>)}</select>
      </div>
    </article>
  );
}

import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import Client from "@/models/Client";
import Deliverable from "@/models/Deliverable";
import Project from "@/models/Project";
import Task from "@/models/Task";

export async function GET(request: Request) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const query = new URL(request.url).searchParams.get("q")?.trim().slice(0, 100) ?? "";
    if (query.length < 2) return NextResponse.json({ results: [] });
    const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = { $regex: safeQuery, $options: "i" };
    const [clients, projects, tasks, deliverables] = await Promise.all([
      Client.find({ userId: user._id, $or: [{ name: regex }, { companyName: regex }, { email: regex }] }).select("name companyName").limit(5).lean(),
      Project.find({ userId: user._id, title: regex }).select("title").limit(5).lean(),
      Task.find({ userId: user._id, title: regex }).select("title").limit(5).lean(),
      Deliverable.find({ userId: user._id, title: regex }).select("title").limit(5).lean(),
    ]);

    const results = [
      ...clients.map((item) => ({ id: String(item._id), title: item.name, subtitle: item.companyName || "Client", href: `/dashboard/clients/${item._id}`, type: "Client" })),
      ...projects.map((item) => ({ id: String(item._id), title: item.title, subtitle: "Project", href: `/dashboard/projects/${item._id}`, type: "Project" })),
      ...tasks.map((item) => ({ id: String(item._id), title: item.title, subtitle: "Task", href: "/dashboard/tasks", type: "Task" })),
      ...deliverables.map((item) => ({ id: String(item._id), title: item.title, subtitle: "Deliverable", href: "/dashboard/deliverables", type: "Deliverable" })),
    ];
    return NextResponse.json({ results });
  } catch (error) {
    return errorResponse(error);
  }
}

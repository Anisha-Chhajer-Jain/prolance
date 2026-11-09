import { Types } from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { taskSchema } from "@/lib/schemas";
import Activity from "@/models/Activity";
import Project from "@/models/Project";
import Task from "@/models/Task";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const { id } = await params;
    if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Task not found." }, { status: 404 });
    const task = await Task.findOne({ _id: id, userId: user._id }).populate("projectId", "title").lean();
    if (!task) return NextResponse.json({ error: "Task not found." }, { status: 404 });
    return NextResponse.json({ task });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const { id } = await params;
    if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Task not found." }, { status: 404 });
    const task = await Task.findOne({ _id: id, userId: user._id });
    if (!task) return NextResponse.json({ error: "Task not found." }, { status: 404 });
    const input = taskSchema.parse(await request.json());
    const project = await Project.findOne({ _id: input.projectId, userId: user._id });
    if (!project) return NextResponse.json({ error: "Choose a project from your account." }, { status: 400 });

    Object.assign(task, {
      ...input,
      projectId: project._id,
      completedAt: input.status === "Completed" ? task.completedAt ?? new Date() : null,
    });
    await task.save();
    await Activity.create({
      userId: user._id,
      projectId: project._id,
      clientId: project.clientId,
      action: input.isMilestone ? "Milestone updated" : "Task updated",
      description: `Updated ${task.title}.`,
    });
    return NextResponse.json({ task });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const { id } = await params;
    if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Task not found." }, { status: 404 });
    const task = await Task.findOneAndDelete({ _id: id, userId: user._id });
    if (!task) return NextResponse.json({ error: "Task not found." }, { status: 404 });
    await Activity.create({
      userId: user._id,
      projectId: task.projectId,
      action: task.isMilestone ? "Milestone deleted" : "Task deleted",
      description: `Removed ${task.title}.`,
    });
    return NextResponse.json({ message: "Task deleted." });
  } catch (error) {
    return errorResponse(error);
  }
}

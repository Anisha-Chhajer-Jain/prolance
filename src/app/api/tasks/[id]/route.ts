import { Types } from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { withOptionalTransaction } from "@/lib/transactions";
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
    const input = taskSchema.parse(await request.json());
    const result = await withOptionalTransaction(async (session) => {
      const task = await Task.findOne({ _id: id, userId: user._id }).session(session ?? null);
      if (!task) return { error: "Task not found.", status: 404 as const };
      const project = await Project.findOne({ _id: input.projectId, userId: user._id }).session(session ?? null);
      if (!project) return { error: "Choose a project from your account.", status: 400 as const };

      Object.assign(task, {
        ...input,
        projectId: project._id,
        completedAt: input.status === "Completed" ? task.completedAt ?? new Date() : null,
      });
      await task.save({ session });
      await Activity.create(
        [{
          userId: user._id,
          projectId: project._id,
          clientId: project.clientId,
          action: input.isMilestone ? "Milestone updated" : "Task updated",
          description: `Updated ${task.title}.`,
        }],
        { session },
      );
      return { task };
    });
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ task: result.task });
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
    const task = await withOptionalTransaction(async (session) => {
      const deletedTask = await Task.findOneAndDelete({ _id: id, userId: user._id }).session(session ?? null);
      if (!deletedTask) return null;
      await Activity.create(
        [{
          userId: user._id,
          projectId: deletedTask.projectId,
          action: deletedTask.isMilestone ? "Milestone deleted" : "Task deleted",
          description: `Removed ${deletedTask.title}.`,
        }],
        { session },
      );
      return deletedTask;
    });
    if (!task) return NextResponse.json({ error: "Task not found." }, { status: 404 });
    return NextResponse.json({ message: "Task deleted." });
  } catch (error) {
    return errorResponse(error);
  }
}

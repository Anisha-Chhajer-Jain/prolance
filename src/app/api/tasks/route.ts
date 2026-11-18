import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { withOptionalTransaction } from "@/lib/transactions";
import { taskSchema } from "@/lib/schemas";
import Activity from "@/models/Activity";
import Project from "@/models/Project";
import Task from "@/models/Task";

export async function GET(request: Request) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId") ?? "";
    const status = searchParams.get("status") ?? "";
    const priority = searchParams.get("priority") ?? "";
    const filter = {
      userId: user._id,
      ...(projectId ? { projectId } : {}),
      ...(status ? { status } : {}),
      ...(priority ? { priority } : {}),
    };
    const tasks = await Task.find(filter)
      .populate("projectId", "title clientId")
      .sort({ deadline: 1, createdAt: -1 })
      .lean();
    const now = new Date();
    return NextResponse.json({
      tasks,
      summary: {
        overdue: tasks.filter((task) => task.status !== "Completed" && task.deadline < now).length,
        dueToday: tasks.filter((task) => task.status !== "Completed" && task.deadline.toDateString() === now.toDateString()).length,
        upcoming: tasks.filter((task) => task.status !== "Completed" && task.deadline > now && task.deadline <= new Date(now.getTime() + 7 * 86400000)).length,
        completed: tasks.filter((task) => task.status === "Completed").length,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const input = taskSchema.parse(await request.json());
    const task = await withOptionalTransaction(async (session) => {
      const project = await Project.findOne({ _id: input.projectId, userId: user._id }).session(session ?? null);
      if (!project) return null;
      const [createdTask] = await Task.create(
        [{
          ...input,
          projectId: project._id,
          userId: user._id,
          completedAt: input.status === "Completed" ? new Date() : null,
        }],
        { session },
      );
      await Activity.create(
        [{
          userId: user._id,
          projectId: project._id,
          clientId: project.clientId,
          action: input.isMilestone ? "Milestone created" : "Task created",
          description: `Added ${createdTask.title} to ${project.title}.`,
        }],
        { session },
      );
      return createdTask;
    });
    if (!task) return NextResponse.json({ error: "Choose a project from your account." }, { status: 400 });
    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

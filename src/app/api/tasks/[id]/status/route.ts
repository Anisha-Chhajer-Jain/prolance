import { Types } from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { taskStatusSchema } from "@/lib/schemas";
import { withOptionalTransaction } from "@/lib/transactions";
import Activity from "@/models/Activity";
import Task from "@/models/Task";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const { id } = await params;
    if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Task not found." }, { status: 404 });
    const input = taskStatusSchema.parse(await request.json());
    const task = await withOptionalTransaction(async (session) => {
      const task = await Task.findOne({ _id: id, userId: user._id }).session(session ?? null);
      if (!task) return null;
      task.status = input.status;
      task.completedAt = input.status === "Completed" ? task.completedAt ?? new Date() : null;
      await task.save({ session });
      await Activity.create(
        [{
          userId: user._id,
          projectId: task.projectId,
          action: task.isMilestone ? "Milestone status changed" : "Task status changed",
          description: `${task.title} is now ${task.status}.`,
        }],
        { session },
      );
      return task;
    });
    if (!task) return NextResponse.json({ error: "Task not found." }, { status: 404 });
    return NextResponse.json({ task });
  } catch (error) {
    return errorResponse(error);
  }
}

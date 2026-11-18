import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { calculateProgress } from "@/lib/calculations";
import { withOptionalTransaction } from "@/lib/transactions";
import { projectSchema } from "@/lib/schemas";
import Activity from "@/models/Activity";
import Client from "@/models/Client";
import Payment from "@/models/Payment";
import Project from "@/models/Project";
import Task from "@/models/Task";

export async function GET(request: Request) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim().slice(0, 100) ?? "";
    const status = searchParams.get("status") ?? "";
    const priority = searchParams.get("priority") ?? "";
    const sort = searchParams.get("sort") ?? "deadline";
    const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const filter = {
      userId: user._id,
      ...(status ? { status } : {}),
      ...(priority ? { priority } : {}),
      ...(safeSearch ? { title: { $regex: safeSearch, $options: "i" } } : {}),
    };
    const sortField = sort === "budget" ? "-budget" : sort === "created" ? "-createdAt" : "deadline";
    const projects = await Project.find(filter).populate("clientId", "name companyName").sort(sortField).lean();
    const projectIds = projects.map((project) => project._id);
    const [taskTotals, paymentTotals] = await Promise.all([
      Task.aggregate([
        { $match: { userId: user._id, projectId: { $in: projectIds } } },
        { $group: { _id: "$projectId", total: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] } } } },
      ]),
      Payment.aggregate([
        { $match: { userId: user._id, projectId: { $in: projectIds } } },
        { $group: { _id: "$projectId", received: { $sum: "$amount" } } },
      ]),
    ]);

    return NextResponse.json({
      projects: projects.map((project) => {
        const tasks = taskTotals.find((item) => item._id.equals(project._id));
        const payments = paymentTotals.find((item) => item._id.equals(project._id));
        return {
          ...project,
          taskCount: tasks?.total ?? 0,
          completedTaskCount: tasks?.completed ?? 0,
          progress: calculateProgress(tasks?.total ?? 0, tasks?.completed ?? 0),
          received: payments?.received ?? 0,
        };
      }),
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
    const input = projectSchema.parse(await request.json());

    const project = await withOptionalTransaction(async (session) => {
      const client = await Client.findOne({ _id: input.clientId, userId: user._id }).session(session ?? null);
      if (!client) return null;
      const [createdProject] = await Project.create(
        [{ ...input, clientId: client._id, userId: user._id }],
        { session },
      );
      await Activity.create(
        [{
          userId: user._id,
          projectId: createdProject._id,
          clientId: client._id,
          action: "Project created",
          description: `Created the project ${createdProject.title}.`,
        }],
        { session },
      );
      return createdProject;
    });
    if (!project) return NextResponse.json({ error: "Choose a client from your account." }, { status: 400 });
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

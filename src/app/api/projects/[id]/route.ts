import { Types, type ClientSession } from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { calculateOutstanding, calculateProgress, sumMoney } from "@/lib/calculations";
import { withOptionalTransaction } from "@/lib/transactions";
import { projectSchema } from "@/lib/schemas";
import Activity from "@/models/Activity";
import Client from "@/models/Client";
import Deliverable from "@/models/Deliverable";
import Payment from "@/models/Payment";
import Project from "@/models/Project";
import Task from "@/models/Task";

type RouteContext = { params: Promise<{ id: string }> };

async function findOwnedProject(id: string, userId: Types.ObjectId, session?: ClientSession) {
  if (!Types.ObjectId.isValid(id)) return null;
  return Project.findOne({ _id: id, userId }).select("+receivedAmount").session(session ?? null);
}

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const { id } = await params;
    const project = await findOwnedProject(id, user._id);
    if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });

    const [client, tasks, deliverables, payments, activity] = await Promise.all([
      Client.findOne({ _id: project.clientId, userId: user._id }).select("name companyName").lean(),
      Task.find({ projectId: project._id, userId: user._id }).sort({ deadline: 1 }).lean(),
      Deliverable.find({ projectId: project._id, userId: user._id }).sort({ updatedAt: -1 }).lean(),
      Payment.find({ projectId: project._id, userId: user._id }).sort({ paymentDate: -1 }).lean(),
      Activity.find({ projectId: project._id, userId: user._id }).sort({ createdAt: -1 }).limit(20).lean(),
    ]);
    const received = sumMoney(payments.map((payment) => payment.amount));

    return NextResponse.json({
      project,
      client,
      tasks,
      deliverables,
      payments,
      activity,
      progress: calculateProgress(tasks.length, tasks.filter((task) => task.status === "Completed").length),
      received,
      outstanding: calculateOutstanding(project.agreedAmount, received),
    });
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
    const input = projectSchema.parse(await request.json());
    const result = await withOptionalTransaction(async (session) => {
      const project = await findOwnedProject(id, user._id, session);
      if (!project) return { error: "Project not found.", status: 404 as const };
      const client = await Client.findOne({ _id: input.clientId, userId: user._id }).session(session ?? null);
      if (!client) return { error: "Choose a client from your account.", status: 400 as const };
      const [paymentSummary] = await Payment.aggregate([
        { $match: { projectId: project._id, userId: user._id } },
        { $group: { _id: null, received: { $sum: "$amount" } } },
      ]).session(session ?? null);
      const actualReceived = paymentSummary?.received ?? 0;
      if (input.agreedAmount < actualReceived) {
        return { error: "Agreed amount cannot be lower than payments already recorded.", status: 409 as const };
      }

      Object.assign(project, { ...input, clientId: client._id, receivedAmount: actualReceived });
      await project.save({ session });
      await Activity.create(
        [{
          userId: user._id,
          projectId: project._id,
          clientId: client._id,
          action: "Project updated",
          description: `Updated the project ${project.title}.`,
        }],
        { session },
      );
      return { project };
    });
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });

    return NextResponse.json({ project: result.project });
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
    const project = await findOwnedProject(id, user._id);
    if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });

    const [taskCount, deliverableCount, paymentCount] = await Promise.all([
      Task.countDocuments({ projectId: project._id, userId: user._id }),
      Deliverable.countDocuments({ projectId: project._id, userId: user._id }),
      Payment.countDocuments({ projectId: project._id, userId: user._id }),
    ]);
    if (taskCount + deliverableCount + paymentCount > 0) {
      return NextResponse.json(
        { error: "This project has tasks, deliverables, or payments. Remove or resolve them before deleting the project." },
        { status: 409 },
      );
    }

    await withOptionalTransaction(async (session) => {
      await Activity.deleteMany({ projectId: project._id, userId: user._id }).session(session ?? null);
      await project.deleteOne({ session });
    });
    return NextResponse.json({ message: "Project deleted." });
  } catch (error) {
    return errorResponse(error);
  }
}

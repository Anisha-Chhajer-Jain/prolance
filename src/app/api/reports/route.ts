import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { calculateOutstanding } from "@/lib/calculations";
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
    const clientId = searchParams.get("clientId") ?? "";
    const projectId = searchParams.get("projectId") ?? "";
    const status = searchParams.get("status") ?? "";
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const startDate = from ? new Date(`${from}T00:00:00.000Z`) : null;
    const endDate = to ? new Date(`${to}T23:59:59.999Z`) : null;
    if (
      (clientId && !Types.ObjectId.isValid(clientId)) ||
      (projectId && !Types.ObjectId.isValid(projectId)) ||
      (startDate && Number.isNaN(startDate.getTime())) ||
      (endDate && Number.isNaN(endDate.getTime())) ||
      (startDate && endDate && startDate > endDate)
    ) {
      return NextResponse.json({ error: "Enter a valid date range." }, { status: 400 });
    }

    const clients = await Client.find({ userId: user._id }).select("name companyName").sort({ name: 1 }).lean();
    const projectsForOptions = await Project.find({ userId: user._id }).select("title clientId status").sort({ title: 1 }).lean();
    const projectFilter = {
      userId: user._id,
      ...(clientId ? { clientId } : {}),
      ...(projectId ? { _id: projectId } : {}),
      ...(status ? { status } : {}),
      ...((startDate || endDate)
        ? {
            createdAt: {
              ...(startDate ? { $gte: startDate } : {}),
              ...(endDate ? { $lte: endDate } : {}),
            },
          }
        : {}),
    };
    const projects = await Project.find(projectFilter).populate("clientId", "name").sort({ deadline: 1 }).lean();
    const projectIds = projects.map((project) => project._id);
    const paymentFilter = {
      userId: user._id,
      projectId: { $in: projectIds },
      ...(clientId ? { clientId } : {}),
      ...((startDate || endDate)
        ? {
            paymentDate: {
              ...(startDate ? { $gte: startDate } : {}),
              ...(endDate ? { $lte: endDate } : {}),
            },
          }
        : {}),
    };
    const [payments, taskTotals] = await Promise.all([
      Payment.find(paymentFilter)
        .populate("projectId", "title")
        .populate("clientId", "name")
        .sort({ paymentDate: -1 })
        .lean(),
      Task.aggregate([
        { $match: { userId: user._id, projectId: { $in: projectIds } } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
    ]);
    const receivedByProject = await Payment.aggregate([
      { $match: { userId: user._id, projectId: { $in: projectIds } } },
      { $group: { _id: "$projectId", received: { $sum: "$amount" } } },
    ]);
    const reportProjects = projects.map((project) => {
      const received = receivedByProject.find((item) => item._id.equals(project._id))?.received ?? 0;
      return {
        ...project,
        received,
        outstanding: calculateOutstanding(project.agreedAmount, received),
      };
    });

    return NextResponse.json({
      clients,
      projectOptions: projectsForOptions,
      projects: reportProjects,
      payments,
      totals: {
        projectCount: reportProjects.length,
        received: payments.reduce((sum, payment) => sum + payment.amount, 0),
        outstanding: reportProjects.reduce((sum, project) => sum + project.outstanding, 0),
        tasksCompleted: taskTotals.find((item) => item._id === "Completed")?.count ?? 0,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

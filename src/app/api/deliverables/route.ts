import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { withOptionalTransaction } from "@/lib/transactions";
import { deliverableSchema } from "@/lib/schemas";
import Activity from "@/models/Activity";
import Deliverable from "@/models/Deliverable";
import Project from "@/models/Project";

export async function GET(request: Request) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId") ?? "";
    const status = searchParams.get("status") ?? "";
    const filter = {
      userId: user._id,
      ...(projectId ? { projectId } : {}),
      ...(status ? { status } : {}),
    };
    const deliverables = await Deliverable.find(filter)
      .populate("projectId", "title")
      .sort({ updatedAt: -1 })
      .lean();
    return NextResponse.json({ deliverables });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const input = deliverableSchema.parse(await request.json());
    const deliverable = await withOptionalTransaction(async (session) => {
      const project = await Project.findOne({ _id: input.projectId, userId: user._id }).session(session ?? null);
      if (!project) return null;
      const [createdDeliverable] = await Deliverable.create(
        [{
          ...input,
          projectId: project._id,
          userId: user._id,
          history: [{ status: input.status, changedAt: new Date() }],
        }],
        { session },
      );
      await Activity.create(
        [{
          userId: user._id,
          projectId: project._id,
          clientId: project.clientId,
          action: "Deliverable created",
          description: `Added the deliverable ${createdDeliverable.title}.`,
        }],
        { session },
      );
      return createdDeliverable;
    });
    if (!deliverable) return NextResponse.json({ error: "Choose a project from your account." }, { status: 400 });
    return NextResponse.json({ deliverable }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

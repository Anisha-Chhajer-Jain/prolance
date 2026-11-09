import { Types } from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { deliverableSchema } from "@/lib/schemas";
import Activity from "@/models/Activity";
import Deliverable from "@/models/Deliverable";
import Project from "@/models/Project";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const { id } = await params;
    if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Deliverable not found." }, { status: 404 });
    const deliverable = await Deliverable.findOne({ _id: id, userId: user._id });
    if (!deliverable) return NextResponse.json({ error: "Deliverable not found." }, { status: 404 });
    const input = deliverableSchema.parse(await request.json());
    const project = await Project.findOne({ _id: input.projectId, userId: user._id });
    if (!project) return NextResponse.json({ error: "Choose a project from your account." }, { status: 400 });

    if (deliverable.status !== input.status) {
      deliverable.history.push({ status: input.status, changedAt: new Date() });
    }
    Object.assign(deliverable, { ...input, projectId: project._id });
    await deliverable.save();
    await Activity.create({
      userId: user._id,
      projectId: project._id,
      clientId: project.clientId,
      action: "Deliverable updated",
      description: `Updated the deliverable ${deliverable.title}.`,
    });
    return NextResponse.json({ deliverable });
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
    if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Deliverable not found." }, { status: 404 });
    const deliverable = await Deliverable.findOneAndDelete({ _id: id, userId: user._id });
    if (!deliverable) return NextResponse.json({ error: "Deliverable not found." }, { status: 404 });
    await Activity.create({
      userId: user._id,
      projectId: deliverable.projectId,
      action: "Deliverable deleted",
      description: `Removed the deliverable ${deliverable.title}.`,
    });
    return NextResponse.json({ message: "Deliverable deleted." });
  } catch (error) {
    return errorResponse(error);
  }
}

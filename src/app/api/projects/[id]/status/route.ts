import { Types } from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { projectStatusSchema } from "@/lib/schemas";
import Activity from "@/models/Activity";
import Project from "@/models/Project";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const { id } = await params;
    if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    const input = projectStatusSchema.parse(await request.json());
    const project = await Project.findOneAndUpdate(
      { _id: id, userId: user._id },
      { status: input.status },
      { new: true, runValidators: true },
    );
    if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });

    await Activity.create({
      userId: user._id,
      projectId: project._id,
      clientId: project.clientId,
      action: "Project status changed",
      description: `${project.title} is now ${project.status}.`,
    });
    return NextResponse.json({ project });
  } catch (error) {
    return errorResponse(error);
  }
}

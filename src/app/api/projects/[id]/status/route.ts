import { Types } from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { projectStatusSchema } from "@/lib/schemas";
import { withOptionalTransaction } from "@/lib/transactions";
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
    const project = await withOptionalTransaction(async (session) => {
      const updatedProject = await Project.findOneAndUpdate(
        { _id: id, userId: user._id },
        { status: input.status },
        { new: true, runValidators: true, session },
      );
      if (!updatedProject) return null;
      await Activity.create(
        [{
          userId: user._id,
          projectId: updatedProject._id,
          clientId: updatedProject.clientId,
          action: "Project status changed",
          description: `${updatedProject.title} is now ${updatedProject.status}.`,
        }],
        { session },
      );
      return updatedProject;
    });
    if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    return NextResponse.json({ project });
  } catch (error) {
    return errorResponse(error);
  }
}

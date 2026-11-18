import { Types } from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { deliverableStatusSchema } from "@/lib/schemas";
import { withOptionalTransaction } from "@/lib/transactions";
import Activity from "@/models/Activity";
import Deliverable from "@/models/Deliverable";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const { id } = await params;
    if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Deliverable not found." }, { status: 404 });
    const input = deliverableStatusSchema.parse(await request.json());
    const deliverable = await withOptionalTransaction(async (session) => {
      const deliverable = await Deliverable.findOne({ _id: id, userId: user._id }).session(session ?? null);
      if (!deliverable) return null;
      if (deliverable.status !== input.status) {
        deliverable.status = input.status;
        deliverable.history.push({ status: input.status, changedAt: new Date() });
        await deliverable.save({ session });
        await Activity.create(
          [{
            userId: user._id,
            projectId: deliverable.projectId,
            action: "Deliverable status changed",
            description: `${deliverable.title} is now ${deliverable.status}.`,
          }],
          { session },
        );
      }
      return deliverable;
    });
    if (!deliverable) return NextResponse.json({ error: "Deliverable not found." }, { status: 404 });
    return NextResponse.json({ deliverable });
  } catch (error) {
    return errorResponse(error);
  }
}

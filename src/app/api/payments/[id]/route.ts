import { Types } from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { withOptionalTransaction } from "@/lib/transactions";
import Activity from "@/models/Activity";
import Payment from "@/models/Payment";
import Project from "@/models/Project";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const { id } = await params;
    if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Payment not found." }, { status: 404 });
    const payment = await Payment.findOne({ _id: id, userId: user._id })
      .populate("projectId", "title")
      .populate("clientId", "name")
      .lean();
    if (!payment) return NextResponse.json({ error: "Payment not found." }, { status: 404 });
    return NextResponse.json({ payment });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const { id } = await params;
    if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Payment not found." }, { status: 404 });

    await withOptionalTransaction(async (session) => {
      const payment = await Payment.findOneAndDelete({ _id: id, userId: user._id }).session(session ?? null);
      if (!payment) return false;

      const project = await Project.findOneAndUpdate(
        { _id: payment.projectId, userId: user._id, receivedAmount: { $gte: payment.amount } },
        { $inc: { receivedAmount: -payment.amount } },
        { new: true, session },
      );
      if (!project) {
        if (!session) await Payment.create(payment.toObject());
        throw new Error("Could not update the project balance. The payment was not deleted.");
      }
      await Activity.create(
        [{
          userId: user._id,
          projectId: project._id,
          clientId: project.clientId,
          action: "Payment deleted",
          description: `Removed a manual payment of ${payment.amount}.`,
        }],
        { session },
      );
      return true;
    }).then((deleted) => {
      if (!deleted) throw new PaymentRequestError("Payment not found.", 404);
    });

    return NextResponse.json({ message: "Payment removed and project balance recalculated." });
  } catch (error) {
    if (error instanceof PaymentRequestError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return errorResponse(error);
  }
}

class PaymentRequestError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
  }
}

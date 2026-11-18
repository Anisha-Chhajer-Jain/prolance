import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { sumMoney } from "@/lib/calculations";
import { paymentSchema } from "@/lib/schemas";
import { withOptionalTransaction } from "@/lib/transactions";
import Activity from "@/models/Activity";
import Payment from "@/models/Payment";
import Project from "@/models/Project";

export async function GET(request: Request) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId") ?? "";
    const clientId = searchParams.get("clientId") ?? "";
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const startDate = from ? new Date(`${from}T00:00:00.000Z`) : null;
    const endDate = to ? new Date(`${to}T23:59:59.999Z`) : null;
    if (
      (startDate && Number.isNaN(startDate.getTime())) ||
      (endDate && Number.isNaN(endDate.getTime())) ||
      (startDate && endDate && startDate > endDate)
    ) {
      return NextResponse.json({ error: "Enter a valid payment date range." }, { status: 400 });
    }
    const dateFilter =
      from || to
        ? {
            paymentDate: {
              ...(startDate ? { $gte: startDate } : {}),
              ...(endDate ? { $lte: endDate } : {}),
            },
          }
        : {};
    const payments = await Payment.find({
      userId: user._id,
      ...(projectId ? { projectId } : {}),
      ...(clientId ? { clientId } : {}),
      ...dateFilter,
    })
      .populate("projectId", "title agreedAmount")
      .populate("clientId", "name companyName")
      .sort({ paymentDate: -1 })
      .lean();
    const total = sumMoney(payments.map((payment) => payment.amount));
    return NextResponse.json({ payments, total });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const input = paymentSchema.parse(await request.json());

    const payment = await withOptionalTransaction(async (session) => {
      const project = await Project.findOneAndUpdate(
        {
          _id: input.projectId,
          userId: user._id,
          $expr: {
            $lte: [
              { $add: [{ $ifNull: ["$receivedAmount", 0] }, input.amount] },
              "$agreedAmount",
            ],
          },
        },
        { $inc: { receivedAmount: input.amount } },
        { new: true, session },
      );
      if (!project) {
        const ownedProject = await Project.findOne({ _id: input.projectId, userId: user._id }).session(session ?? null);
        if (!ownedProject) throw new PaymentRequestError("Choose a project from your account.", 400);
        throw new PaymentRequestError("This payment exceeds the project’s outstanding balance.", 409);
      }

      const created = await Payment.create(
        [{
          ...input,
          projectId: project._id,
          clientId: project.clientId,
          userId: user._id,
        }],
        { session },
      );
      const record = created[0];
      await Activity.create(
        [{
          userId: user._id,
          projectId: project._id,
          clientId: project.clientId,
          action: "Payment recorded",
          description: `Recorded a manual payment of ${input.amount}.`,
        }],
        { session },
      );
      return record;
    });

    return NextResponse.json({ payment }, { status: 201 });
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

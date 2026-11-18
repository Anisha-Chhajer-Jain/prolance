import { Types } from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { sumMoney } from "@/lib/calculations";
import { withOptionalTransaction } from "@/lib/transactions";
import { clientSchema } from "@/lib/schemas";
import Activity from "@/models/Activity";
import Client from "@/models/Client";
import Payment from "@/models/Payment";
import Project from "@/models/Project";

type RouteContext = { params: Promise<{ id: string }> };

async function findOwnedClient(id: string, userId: Types.ObjectId) {
  if (!Types.ObjectId.isValid(id)) return null;
  return Client.findOne({ _id: id, userId });
}

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

    const { id } = await params;
    const client = await findOwnedClient(id, user._id);
    if (!client) return NextResponse.json({ error: "Client not found." }, { status: 404 });

    const [projects, payments] = await Promise.all([
      Project.find({ clientId: client._id, userId: user._id }).sort({ deadline: 1 }).lean(),
      Payment.find({ clientId: client._id, userId: user._id })
        .populate("projectId", "title")
        .sort({ paymentDate: -1 })
        .lean(),
    ]);

    return NextResponse.json({
      client,
      projects,
      payments,
      stats: {
        totalProjects: projects.length,
        completedProjects: projects.filter((project) => project.status === "Completed").length,
        totalPaid: sumMoney(payments.map((payment) => payment.amount)),
      },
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
    const input = clientSchema.parse(await request.json());
    const updatedClient = await withOptionalTransaction(async (session) => {
      const client = await findOwnedClient(id, user._id);
      if (!client) return null;
      client.set({ ...input, email: input.email.toLowerCase() });
      await client.save({ session });
      await Activity.create(
        [{
          userId: user._id,
          clientId: client._id,
          action: "Client updated",
          description: `Updated ${client.name}'s client details.`,
        }],
        { session },
      );
      return client;
    });
    if (!updatedClient) return NextResponse.json({ error: "Client not found." }, { status: 404 });

    return NextResponse.json({ client: updatedClient });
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
    const client = await findOwnedClient(id, user._id);
    if (!client) return NextResponse.json({ error: "Client not found." }, { status: 404 });

    const linkedProjects = await Project.find({ clientId: client._id, userId: user._id })
      .select("title status")
      .lean();
    if (linkedProjects.length > 0) {
      return NextResponse.json(
        {
          error: "This client has linked projects. Reassign or remove those projects before deleting the client.",
          projects: linkedProjects.map((project) => project.title),
        },
        { status: 409 },
      );
    }

    await withOptionalTransaction(async (session) => {
      await Payment.deleteMany({ clientId: client._id, userId: user._id }).session(session ?? null);
      await Activity.deleteMany({ clientId: client._id, userId: user._id }).session(session ?? null);
      await client.deleteOne({ session });
    });

    return NextResponse.json({ message: "Client deleted." });
  } catch (error) {
    return errorResponse(error);
  }
}

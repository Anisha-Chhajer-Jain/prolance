import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { withOptionalTransaction } from "@/lib/transactions";
import { clientSchema } from "@/lib/schemas";
import Activity from "@/models/Activity";
import Client from "@/models/Client";
import Payment from "@/models/Payment";
import Project from "@/models/Project";

export async function GET(request: Request) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim().slice(0, 100) ?? "";
    const sort = searchParams.get("sort") ?? "newest";
    const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const filter = {
      userId: user._id,
      ...(safeSearch
        ? {
            $or: [
              { name: { $regex: safeSearch, $options: "i" } },
              { email: { $regex: safeSearch, $options: "i" } },
              { companyName: { $regex: safeSearch, $options: "i" } },
            ],
          }
        : {}),
    };
    const sortOrder = sort === "name" ? "name" : "-createdAt";
    const clients = await Client.find(filter).sort(sortOrder).lean();
    const clientIds = clients.map((client) => client._id);
    const [projectTotals, paymentTotals] = await Promise.all([
      Project.aggregate([
        { $match: { userId: user._id, clientId: { $in: clientIds } } },
        { $group: { _id: "$clientId", total: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] } } } },
      ]),
      Payment.aggregate([
        { $match: { userId: user._id, clientId: { $in: clientIds } } },
        { $group: { _id: "$clientId", paid: { $sum: "$amount" } } },
      ]),
    ]);

    const result = clients.map((client) => ({
      ...client,
      projectCount: projectTotals.find((item) => item._id.equals(client._id))?.total ?? 0,
      completedProjects: projectTotals.find((item) => item._id.equals(client._id))?.completed ?? 0,
      totalPaid: paymentTotals.find((item) => item._id.equals(client._id))?.paid ?? 0,
    }));

    return NextResponse.json({ clients: result });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

    const input = clientSchema.parse(await request.json());
    const client = await withOptionalTransaction(async (session) => {
      const [createdClient] = await Client.create(
        [{ ...input, email: input.email.toLowerCase(), userId: user._id }],
        { session },
      );
      await Activity.create(
        [{
          userId: user._id,
          clientId: createdClient._id,
          action: "Client created",
          description: `Added ${createdClient.name} as a client.`,
        }],
        { session },
      );
      return createdClient;
    });

    return NextResponse.json({ client }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

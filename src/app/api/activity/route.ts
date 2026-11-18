import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import Activity from "@/models/Activity";

export async function GET() {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const activities = await Activity.find({ userId: user._id })
      .populate("projectId", "title")
      .populate("clientId", "name")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();
    return NextResponse.json({ activities });
  } catch (error) {
    return errorResponse(error);
  }
}

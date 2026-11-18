import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { connectToDatabase } from "@/lib/mongodb";
import { getDashboardData } from "@/lib/services/dashboard";

export async function GET() {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const data = await getDashboardData(user._id);
    return NextResponse.json(data);
  } catch (error) {
    return errorResponse(error);
  }
}

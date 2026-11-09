import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in to continue." }, { status: 401 });
    }
    return NextResponse.json({ user });
  } catch (error) {
    console.error("Could not load the current user:", error);
    return NextResponse.json({ error: "Could not load your account." }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { createSession, verifyPassword } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { loginSchema } from "@/lib/schemas";
import User from "@/models/User";

export async function POST(request: Request) {
  try {
    const input = loginSchema.parse(await request.json());
    await connectToDatabase();

    const user = await User.findOne({ email: input.email.toLowerCase() }).select("+password");
    if (!user || !(await verifyPassword(input.password, user.password))) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }

    await createSession(user.id);
    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    return errorResponse(error);
  }
}

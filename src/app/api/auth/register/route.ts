import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { createSession, hashPassword } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { registerSchema } from "@/lib/schemas";
import User from "@/models/User";

export async function POST(request: Request) {
  try {
    const input = registerSchema.parse(await request.json());
    await connectToDatabase();

    const existingUser = await User.findOne({ email: input.email.toLowerCase() });
    if (existingUser) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const user = await User.create({
      name: input.name,
      email: input.email.toLowerCase(),
      password: await hashPassword(input.password),
    });

    await createSession(user.id);
    return NextResponse.json(
      { user: { id: user.id, name: user.name, email: user.email } },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

import { NextResponse } from "next/server";
import { getSessionUser, hashPassword, verifyPassword } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { connectToDatabase } from "@/lib/mongodb";
import { profileSchema } from "@/lib/schemas";
import User from "@/models/User";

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
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    await connectToDatabase();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const input = profileSchema.parse(await request.json());
    const account = await User.findById(user._id).select("+password");
    if (!account) return NextResponse.json({ error: "Account not found." }, { status: 404 });

    if (input.newPassword) {
      if (!input.currentPassword || !(await verifyPassword(input.currentPassword, account.password))) {
        return NextResponse.json({ error: "Your current password is incorrect." }, { status: 400 });
      }
      account.password = await hashPassword(input.newPassword);
    }

    account.name = input.name;
    account.email = input.email.toLowerCase();
    await account.save();
    return NextResponse.json({ user: { id: account.id, name: account.name, email: account.email } });
  } catch (error) {
    return errorResponse(error);
  }
}

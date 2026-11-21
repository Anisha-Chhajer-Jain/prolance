import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

export async function createSession(userId: string) {
  void userId;
  // Authentication is disabled; all workspace data belongs to the normal local workspace user.
}

export async function clearSession() {
  // Authentication is disabled, so there is no session to clear.
}

export async function getSessionUser() {
  await connectToDatabase();

  const workspaceEmail = "workspace@prolance.local";
  let user = await User.findOne({ email: workspaceEmail }).select("name email").lean();

  if (!user) {
    try {
      user = await User.create({
        name: "Prolance Workspace",
        email: workspaceEmail,
        password: await hashPassword(randomUUID()),
      });
    } catch (error) {
      user = await User.findOne({ email: workspaceEmail }).select("name email").lean();
      if (!user) throw error;
    }
  }

  return user;
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

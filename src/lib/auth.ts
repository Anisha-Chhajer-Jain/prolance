import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { Types } from "mongoose";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

const cookieName = "prolance_session";
const sessionDuration = 60 * 60 * 24 * 7;

const sessionUserSchema = z.object({
  userId: z.string().refine(Types.ObjectId.isValid),
});

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be set to a random value of at least 32 characters.");
  }
  return secret;
}

export async function createSession(userId: string) {
  const token = jwt.sign({ userId }, getJwtSecret(), { expiresIn: sessionDuration });
  const cookieStore = await cookies();

  cookieStore.set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionDuration,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(cookieName);
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(cookieName)?.value;
  if (!token) return null;

  let userId: string;
  const secret = getJwtSecret();
  try {
    const payload = jwt.verify(token, secret);
    const session = sessionUserSchema.safeParse(payload);
    if (!session.success) return null;
    userId = session.data.userId;
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) return null;
    throw error;
  }

  await connectToDatabase();
  return User.findById(userId).select("name email").lean();
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function getSessionCookieName() {
  return cookieName;
}

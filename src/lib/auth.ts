import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

const SESSION_COOKIE = "prolance_session";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      // Hard stop — never silently use a weak secret in production.
      throw new Error(
        "[prolance] JWT_SECRET is not set. " +
          "Add it to your hosting platform's environment variables before starting the server."
      );
    }
    // Development-only fallback — loud warning so it is never overlooked.
    console.warn(
      "\x1b[33m[prolance] WARNING: JWT_SECRET is not set in .env.local. " +
        "Using a temporary development secret. Set JWT_SECRET before deploying.\x1b[0m"
    );
    return "prolance-dev-only-secret-do-not-use-in-production";
  }

  return secret;
}

export async function createSession(userId: string) {
  const token = jwt.sign({ sub: userId }, getJwtSecret(), { expiresIn: "7d" });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSessionUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const payload = jwt.verify(token, getJwtSecret()) as { sub: string };
    await connectToDatabase();
    const user = await User.findById(payload.sub).select("name email").lean();
    return user || null;
  } catch {
    return null;
  }
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

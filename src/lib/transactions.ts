import mongoose, { type ClientSession } from "mongoose";

function isTransactionUnavailable(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const candidate = error as { code?: number; message?: string };
  return (
    candidate.code === 20 ||
    candidate.message?.includes("Transaction numbers are only allowed") === true ||
    candidate.message?.includes("does not support transactions") === true
  );
}

export async function withOptionalTransaction<T>(
  work: (session?: ClientSession) => Promise<T>,
) {
  const session = await mongoose.startSession();
  try {
    const result = await session.withTransaction(() => work(session));
    if (result === undefined) {
      throw new Error("Database transaction completed without returning a result.");
    }
    return result;
  } catch (error) {
    if (!isTransactionUnavailable(error)) throw error;
    return work();
  } finally {
    await session.endSession();
  }
}

import mongoose from "mongoose";

type MongooseCache = {
  connection: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

declare global {
  // Keep one connection while Next.js reloads files during development.
  var mongooseCache: MongooseCache | undefined;
}

const cached = (global.mongooseCache ??= {
  connection: null,
  promise: null,
});

export async function connectToDatabase() {
  if (cached.connection) {
    return cached.connection;
  }

  const connectionString = process.env.MONGODB_URI;

  if (!connectionString) {
    throw new Error("Please set MONGODB_URI in your environment variables.");
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(connectionString);
  }

  try {
    cached.connection = await cached.promise;
    return cached.connection;
  } catch (error) {
    cached.promise = null;
    throw error;
  }
}

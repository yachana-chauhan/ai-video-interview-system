import mongoose from "mongoose";
import { logger } from "./logger.js";

let connected = false;

export async function connectMongo(): Promise<void> {
  const uri = process.env["MONGODB_URI"];
  if (!uri) {
    logger.warn("MONGODB_URI not set — MongoDB integration disabled");
    return;
  }
  if (connected) return;
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    connected = true;
    logger.info("MongoDB connected");
  } catch (err) {
    logger.error({ err }, "MongoDB connection failed — continuing without MongoDB");
  }
}

export function isMongoConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export default mongoose;

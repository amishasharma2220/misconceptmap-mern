// Starts a throwaway MongoDB in memory for API tests.
// The first run downloads a MongoDB binary (about 100 MB), so it can be slow once.
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { seedContent } from "../../src/utils/seedContent.js";

let server;
const CONTENT = ["subjects", "concepts", "misconceptions", "questions"];

export async function startDB() {
  process.env.JWT_SECRET = "test_secret";
  server = await MongoMemoryServer.create();
  await mongoose.connect(server.getUri());
  await seedContent();
}

export async function stopDB() {
  await mongoose.disconnect();
  if (server) await server.stop();
}

// Clears users, attempts and mastery between tests but keeps the question bank
export async function clearUserData() {
  const { collections } = mongoose.connection;
  for (const name of Object.keys(collections)) {
    if (!CONTENT.includes(name)) await collections[name].deleteMany({});
  }
}

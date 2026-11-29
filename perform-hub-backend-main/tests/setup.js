// Runs before every test file: starts a throwaway MongoDB in memory, so tests
// never touch Atlas (development or production) and need no internet.
import { afterAll, afterEach, beforeAll } from "vitest"
import mongoose from "mongoose"
import { MongoMemoryServer } from "mongodb-memory-server"

process.env.NODE_ENV = "test"
process.env.JWT_SECRET = "test-only-jwt-secret"
process.env.CLIENT_URL = "http://localhost:5173"

let mongo

beforeAll(async () => {
  mongo = await MongoMemoryServer.create()
  await mongoose.connect(mongo.getUri())
})

// Every test starts from an empty database
afterEach(async () => {
  const collections = await mongoose.connection.db.collections()
  await Promise.all(collections.map((c) => c.deleteMany({})))
})

afterAll(async () => {
  await mongoose.disconnect()
  await mongo?.stop()
})

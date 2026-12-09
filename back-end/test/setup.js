import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";

process.env.JWT_SECRET = "test-secret";

let mongod;

before(async function () {
  this.timeout(120000);
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

beforeEach(async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

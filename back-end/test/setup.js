import dotenv from "dotenv";
import mongoose from "mongoose";

before(async function () {
  this.timeout(20000);
  dotenv.config();
  await mongoose.connect(process.env.DB_URL, {
    dbName: "swipeshare-test",
  });
});

after(async () => {
  await mongoose.disconnect();
});

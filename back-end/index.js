import dotenv from "dotenv";
import { app } from "./app.js";
import { connect } from "./lib/db.js";

dotenv.config();

await connect();

app.listen(process.env.PORT || 3000, () => {
  console.log(`Server is running on port ${process.env.PORT || 3000}`);
});

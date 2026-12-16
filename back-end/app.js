import express from "express";
import authRouter from "./routes/auth.js";
import listingsRouter from "./routes/listings.js";
import miscRouter from "./routes/misc.js";
import purchasesRouter from "./routes/purchases.js";
import reviewsRouter from "./routes/reviews.js";

export const app = express();
app.use(express.json());

app.use(authRouter);
app.use(listingsRouter);
app.use(purchasesRouter);
app.use(reviewsRouter);
app.use(miscRouter);

app.use((req, res) => {
  res.status(404).json({ message: "Not found" });
});

app.use((err, req, res, _next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Request body must be valid JSON" });
  }
  const status = err.status ?? err.statusCode ?? 500;
  if (status < 500) {
    return res.status(status).json({ message: err.message });
  }
  console.error(err);
  return res.status(500).json({ message: "Something went wrong" });
});

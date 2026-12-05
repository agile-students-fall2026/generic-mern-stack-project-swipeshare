import express from "express";
import { createReviewSchema, errorMessage } from "../../shared/schemas.js";
import { getCurrentUser } from "../lib/authhelper.js";
import { mongoose } from "mongoose";
import { reviewSchema, purchaseSchema, userSchema } from "../lib/db.js";

const router = express.Router();

router.post("/api/review", async (req, res) => {
  const result = createReviewSchema.safeParse(req.body ?? {});
  if (!result.success) {
    return res.status(400).json({ message: errorMessage(result.error) });
  }
  const currUser = getCurrentUser(req.headers.authorization);
  if (!currUser) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const dbPurchaseModel = mongoose.models.purchase || mongoose.model('purchase', purchaseSchema);
  const targetPurchase = dbPurchaseModel.findOne({ _id: result.data.purchaseId }).exec();
  const target = targetPurchase.seller.equals(currUser._id) ? targetPurchase.buyer : targetPurchase.seller;
  const dbReviewModel = mongoose.models.review || mongoose.model('review', reviewSchema);
  const review = new dbReviewModel({
    author: currUser._id,
    target: target._id,
    purchaseId: result.data.purchaseId,
    rating: result.data.rating,
    comment: result.data.comment,
  });
  review.save();
  res.status(201).json({});
});

export default router;

import express from "express";
import { mongoose } from "mongoose";
import { createReviewSchema, errorMessage } from "../../shared/schemas.js";
import { getCurrentUser } from "../lib/authhelper.js";
import {
  listingSchema,
  purchaseSchema,
  reviewSchema,
  userSchema,
} from "../lib/db.js";

const router = express.Router();

router.post("/api/review", async (req, res) => {
  const result = createReviewSchema.safeParse(req.body ?? {});
  if (!result.success) {
    return res.status(400).json({ message: errorMessage(result.error) });
  }
  const currUser = await getCurrentUser(req.headers.authorization);
  if (!currUser) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const dbPurchaseModel =
    mongoose.models.purchase || mongoose.model("purchase", purchaseSchema);
  const dbReviewModel =
    mongoose.models.review || mongoose.model("review", reviewSchema);
  const dbUserModel =
    mongoose.models.user || mongoose.model("user", userSchema);
  const dbListingModel =
    mongoose.models.listing || mongoose.model("listing", listingSchema);
  const targetPurchase = await dbPurchaseModel
    .findOne({ _id: result.data.purchaseId })
    .populate({
      path: "listingId",
      model: "listing",
      populate: {
        path: "seller",
        model: "user",
      },
    });
  const target =
    targetPurchase.listingId.seller._id == currUser._id
      ? targetPurchase.buyer
      : targetPurchase.listingId.seller._id;
  const review = new dbReviewModel({
    author: currUser._id,
    target: target,
    purchaseId: result.data.purchaseId,
    rating: result.data.rating,
    comment: result.data.comment,
  });
  await review.save();
  // get average rating of target user and update their rating
  const reviews = await dbReviewModel
    .find({ target: target, rating: { $ne: -1 } })
    .exec();
  const avgRating =
    reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length;
  const targetUser = await dbUserModel.findOne({ _id: target }).exec();
  targetUser.rating = reviews.length ? (avgRating / 2).toFixed(2) : null;
  await targetUser.save();
  res.status(201).json({});
});

export default router;

import express from "express";
import { mongoose } from "mongoose";
import { createPurchaseSchema } from "../../shared/schemas.js";
import { purchaseData } from "../data.js";
import { getCurrentUser } from "../lib/authhelper.js";
import {
  listingSchema,
  locationSchema,
  purchaseSchema,
  userSchema,
} from "../lib/db.js";

const router = express.Router();

router.post("/api/purchases", async (req, res) => {
  const currUser = await getCurrentUser(req.headers.authorization);
  if (!currUser) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const result = createPurchaseSchema.safeParse(req.body ?? {});
  if (!result.success) {
    return res.status(400).json({ message: result.error.message });
  }
  const dbListingModel =
    mongoose.models.listing || mongoose.model("listing", listingSchema);
  const listing = dbListingModel.findOne({ _id: result.data.listingId }).exec();
  if (!listing) {
    return res.status(404).json({ message: "Listing not found" });
  }
  const dbUserModel =
    mongoose.models.user || mongoose.model("user", userSchema);
  const seller = dbUserModel.findOne({ _id: result.data.sellerId }).exec();
  if (!seller) {
    return res.status(404).json({ message: "Seller not found" });
  }
  const dbPurchaseModel =
    mongoose.models.purchase || mongoose.model("purchase", purchaseSchema);
  const purchase = new dbPurchaseModel({
    listingId: result.data.listingId,
    buyer: currUser._id,
    diningHall: result.data.diningHallId,
    meetAt: result.data.meetAt,
    status: "pending",
    createdAt: new Date().toISOString(),
  });
  await purchase.save();
  const populatedData = await dbPurchaseModel
    .findOne({ _id: purchase._id })
    .populate("buyer")
    .populate({
      path: "listingId",
      model: "listing",
      populate: {
        path: "seller",
        model: "user",
      },
    })
    .exec();
  const toReturn = {
    _id: populatedData._id,
    listingId: populatedData.listingId,
    fulfillment: populatedData.listingId.fulfillment,
    seller: populatedData.listingId.seller,
    buyer: currUser,
    price: populatedData.listingId.price,
    paymentMethods: populatedData.listingId.paymentMethods,
    diningHall: populatedData.diningHall,
    meetAt: populatedData.meetAt,
    status: populatedData.status,
    createdAt: populatedData.createdAt,
  };
  return res.status(201).json(toReturn);
});

router.get("/api/purchases/:id", async (req, res) => {
  // const purchase = purchaseData.find((p) => p.id === req.params.id);
  const dbPurchaseModel =
    mongoose.models.purchase || mongoose.model("purchase", purchaseSchema);
  const dbUserModel =
    mongoose.models.user || mongoose.model("user", userSchema);
  const dbListingModel =
    mongoose.models.listing || mongoose.model("listing", listingSchema);
  const dbLocationModel =
    mongoose.models.location || mongoose.model("location", locationSchema);
  const purchase = await dbPurchaseModel
    .findOne({ _id: req.params.id })
    .populate("buyer")
    .populate("diningHall")
    .populate({
      path: "listingId",
      model: "listing",
      populate: {
        path: "seller",
        model: "user",
      },
    })
    .exec();
  if (!purchase) return res.status(404).json({ message: "Purchase not found" });
  return res.json(purchase);
});

router.post("/api/purchases/:id/complete", async (req, res) => {
  // const purchase = purchaseData.find((p) => p.id === req.params.id);
  const dbPurchaseModel =
    mongoose.models.purchase || mongoose.model("purchase", purchaseSchema);
  const purchase = await dbPurchaseModel.findOne({ _id: req.params.id }).exec();
  if (!purchase) return res.status(404).json({ message: "Purchase not found" });
  purchase.status = "completed";
  await purchase.save();
  return res.json(purchase);
});

router.post("/api/purchases/:id/cancel", async (req, res) => {
  // const purchase = purchaseData.find((p) => p.id === req.params.id);
  const dbPurchaseModel =
    mongoose.models.purchase || mongoose.model("purchase", purchaseSchema);
  const purchase = await dbPurchaseModel.findOne({ _id: req.params.id }).exec();
  if (!purchase) return res.status(404).json({ message: "Purchase not found" });
  purchase.status = "cancelled";
  await purchase.save();
  return res.json(purchase);
});

export default router;

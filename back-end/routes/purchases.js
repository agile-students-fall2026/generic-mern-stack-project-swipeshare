import express from "express";
import { purchaseData } from "../data.js";
import { mongoose } from "mongoose";
import { purchaseSchema, userSchema, listingSchema } from "../lib/db.js";
import { createPurchaseSchema } from "../../shared/schemas.js";
import { getCurrentUser } from "../lib/authhelper.js";

const router = express.Router();

router.post("/api/purchases", (req, res) => {
  const currUser = getCurrentUser(req.headers.authorization);
  if (!currUser) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const result = createPurchaseSchema.safeParse(req.body ?? {});
  if (!result.success) {
    return res.status(400).json({ message: result.error.message });
  }
  const dbListingModel = mongoose.models.listing || mongoose.model('listing', listingSchema);
  const listing = dbListingModel.findOne({ _id: result.data.listingId }).exec();
  if (!listing) {
    return res.status(404).json({ message: "Listing not found" });
  }
  const dbUserModel = mongoose.models.user || mongoose.model('user', userSchema);
  const seller = dbUserModel.findOne({ _id: result.data.sellerId }).exec();
  if (!seller) {
    return res.status(404).json({ message: "Seller not found" });
  }
  const dbPurchaseModel = mongoose.models.purchase || mongoose.model('purchase', purchaseSchema);
  const purchase = new dbPurchaseModel({
    listingId: result.data.listingId,
    buyer: currUser._id,
    diningHall: result.data.diningHall,
    meetAt: result.data.meetAt,
    status: "pending",
    createdAt: new Date().toISOString(),
  });
  purchase.save();
  return res.status(201).json(purchaseData[0]);
});

router.get("/api/purchases/:id", (req, res) => {
  // const purchase = purchaseData.find((p) => p.id === req.params.id);
  const dbPurchaseModel = mongoose.models.purchase || mongoose.model('purchase', purchaseSchema);
  if (!purchase) return res.status(404).json({ message: "Purchase not found" });
  const purchase = dbPurchaseModel.findOne({ _id: req.params.id }).exec();
  const dbUserModel = mongoose.models.user || mongoose.model('user', userSchema);
  const seller = dbUserModel.findOne({ _id: purchase.seller }).exec();
  const buyer = dbUserModel.findOne({ _id: purchase.buyer }).exec();
  purchase.seller = seller;
  purchase.buyer = buyer;
  return res.json(purchase);
});

router.post("/api/purchases/:id/complete", (req, res) => {
  const purchase = purchaseData.find((p) => p.id === req.params.id);
  if (!purchase) return res.status(404).json({ message: "Purchase not found" });
  return res.json({ ...purchase, status: "completed" });
});

router.post("/api/purchases/:id/cancel", (req, res) => {
  const purchase = purchaseData.find((p) => p.id === req.params.id);
  if (!purchase) return res.status(404).json({ message: "Purchase not found" });
  return res.json({ ...purchase, status: "cancelled" });
});

export default router;

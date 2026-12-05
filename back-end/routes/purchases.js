import express from "express";
import { purchaseData } from "../data.js";
import { mongoose } from "mongoose";
import { purchaseSchema, userSchema, listingSchema } from "../lib/db.js";
import { createPurchaseSchema } from "../../shared/schemas.js";
import { getCurrentUser } from "../lib/authhelper.js";

const router = express.Router();

router.post("/api/purchases", async (req, res) => {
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
  await purchase.save();
  const populatedData = await dbPurchaseModel.findOne({ _id: purchase._id }).populate('buyer').populate({
    'path': 'listingId', 'model': 'listing',
    populate: {
      'path': 'seller', 'model': 'user'
    }
  }).exec();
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

// meetat status createdat id

// {
//     id: "p1",
//     listingId: "l2",
//     fulfillment: "in_person",
//     seller: {
//       id: "s2",
//       firstName: "Sherry",
//       lastInitial: "T",
//       rating: 4.3,
//       avatarUrl: "https://picsum.photos/seed/s2/200",
//       phone: "212-555-0102",
//     },
//     buyer: { ...currentUser, phone: "212-555-0100" },
//     price: 700,
//     paymentMethods: ["venmo", "cash"],
//     paymentInfo: "Venmo @sherry-t",
//     diningHall: halls("Lipton")[0],
//     meetAt: minutesFromNow(30),
//     status: "pending",
//     createdAt: minutesFromNow(-5),
//   },

router.get("/api/purchases/:id", async (req, res) => {
  // const purchase = purchaseData.find((p) => p.id === req.params.id);
  const dbPurchaseModel = mongoose.models.purchase || mongoose.model('purchase', purchaseSchema);
  const dbUserModel = mongoose.models.user || mongoose.model('user', userSchema);
  const dbListingModel = mongoose.models.listing || mongoose.model('listing', listingSchema);
  const purchase = await dbPurchaseModel.findOne({ _id: req.params.id }).populate('buyer').populate({
    'path': 'listingId', 'model': 'listing',
    populate: {
      'path': 'seller', 'model': 'user'
    }
  }).exec();
  if (!purchase) return res.status(404).json({ message: "Purchase not found" });
  return res.json(purchase);
});

router.post("/api/purchases/:id/complete", (req, res) => {
  // const purchase = purchaseData.find((p) => p.id === req.params.id);
  const dbPurchaseModel = mongoose.models.purchase || mongoose.model('purchase', purchaseSchema);
  const purchase = dbPurchaseModel.findOne({ _id: req.params.id }).exec();
  if (!purchase) return res.status(404).json({ message: "Purchase not found" });
  purchase.status = "completed";
  purchase.save();
  return res.json({ ...purchase, status: "completed" });
});

router.post("/api/purchases/:id/cancel", (req, res) => {
  // const purchase = purchaseData.find((p) => p.id === req.params.id);
  const dbPurchaseModel = mongoose.models.purchase || mongoose.model('purchase', purchaseSchema);
  const purchase = dbPurchaseModel.findOne({ _id: req.params.id }).exec();
  if (!purchase) return res.status(404).json({ message: "Purchase not found" });
  purchase.status = "cancelled";
  purchase.save();
  return res.json({ ...purchase, status: "cancelled" });
});

export default router;

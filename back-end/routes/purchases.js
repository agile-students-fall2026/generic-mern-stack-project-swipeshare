import express from "express";
import { mongoose } from "mongoose";
import { createPurchaseSchema } from "../../shared/schemas.js";
import { purchaseData } from "../data.js";
import { listingSchema, locationSchema, purchaseSchema } from "../lib/db.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { User } from "../models/User.js";

const router = express.Router();

router.post("/api/purchases", requireAuth, async (req, res) => {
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
  const seller = User.findOne({ _id: result.data.sellerId }).exec();
  if (!seller) {
    return res.status(404).json({ message: "Seller not found" });
  }
  const dbPurchaseModel =
    mongoose.models.purchase || mongoose.model("purchase", purchaseSchema);
  const purchase = new dbPurchaseModel({
    listingId: result.data.listingId,
    buyer: req.user._id,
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
    buyer: req.user,
    price: populatedData.listingId.price,
    paymentMethods: populatedData.listingId.paymentMethods,
    diningHall: populatedData.diningHall,
    meetAt: populatedData.meetAt,
    status: populatedData.status,
    createdAt: populatedData.createdAt,
  };
  return res.status(201).json(toReturn);
});

async function findOwnPurchase(req) {
  if (!mongoose.isValidObjectId(req.params.id)) return null;
  const dbPurchaseModel =
    mongoose.models.purchase || mongoose.model("purchase", purchaseSchema);
  const dbListingModel =
    mongoose.models.listing || mongoose.model("listing", listingSchema);
  const purchase = await dbPurchaseModel.findOne({ _id: req.params.id }).exec();
  if (!purchase) return null;
  const listing = await dbListingModel
    .findOne({ _id: purchase.listingId })
    .exec();
  const isBuyer = purchase.buyer?.equals(req.user._id);
  const isSeller = listing?.seller?.equals(req.user._id);
  return isBuyer || isSeller ? purchase : null;
}

router.get("/api/purchases/:id", requireAuth, async (req, res) => {
  const own = await findOwnPurchase(req);
  if (!own) return res.status(404).json({ message: "Purchase not found" });
  const dbPurchaseModel =
    mongoose.models.purchase || mongoose.model("purchase", purchaseSchema);
  if (!mongoose.models.location) mongoose.model("location", locationSchema);
  const purchase = await dbPurchaseModel
    .findOne({ _id: own._id })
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
  return res.json(purchase);
});

const setStatus = (status) => async (req, res) => {
  const purchase = await findOwnPurchase(req);
  if (!purchase) return res.status(404).json({ message: "Purchase not found" });
  if (purchase.status !== "pending") {
    return res
      .status(409)
      .json({ message: `Purchase is already ${purchase.status}` });
  }
  purchase.status = status;
  await purchase.save();
  return res.json(purchase);
};

router.post("/api/purchases/:id/complete", requireAuth, setStatus("completed"));

router.post("/api/purchases/:id/cancel", requireAuth, setStatus("cancelled"));

export default router;

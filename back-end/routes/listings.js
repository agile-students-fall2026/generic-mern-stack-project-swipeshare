import express from "express";
import { locations } from "../../shared/locations.js";
import { createListingSchema, errorMessage } from "../../shared/schemas.js";
import { currentUser, listingData, purchaseData } from "../data.js";
import jwt from "jsonwebtoken";
import { mongoose } from "mongoose";
import { userSchema, listingSchema, purchaseSchema, locationSchema } from "../lib/db.js";
import { getCurrentUser } from "../lib/authhelper.js";

const router = express.Router();

router.get("/api/listings", async (req, res) => {
  const params = req.query;
  const listingsModel = mongoose.models.listing || mongoose.model('listing', listingSchema);
  const userModel = mongoose.models.user || mongoose.model('user', userSchema);
  const locationModel = mongoose.models.location || mongoose.model('location', locationSchema);
  let listings = await listingsModel.find(params).populate('seller').populate({
    path: 'diningHalls',
    model: 'location',
  }).exec();
  return res.json(listings);
});

router.get("/api/test/populate", async (req, res) => {
  mongoose.set('debug', true);
  // console.log(await ({test: new mongoose.Schema.Types.ObjectId("5d477f3c1ca48e0934e57626")}).populate({'path': 'test', 'model': 'location'}).execPopulate());
  const locationModel = mongoose.models.location || mongoose.model('location', locationSchema);
  const userModel = mongoose.models.user || mongoose.model('user', userSchema);
  console.log(await locationModel.findById("5d477f3c1ca48e0934e57626").exec());
  const testObjId = "5d477f3c1ca48e0934e57626";
  const populatedLocation = await locationModel.findOne({ _id: "5d477f3c1ca48e0934e57626" }).exec();
  return res.json(populatedLocation);
});

router.get("/api/listings/:id", async (req, res) => {
  // const listing = listingData.find((l) => l.id === req.params.id);
  const dbListingModel = mongoose.models.listing || mongoose.model('listing', listingSchema);
  const dbUserModel = mongoose.models.user || mongoose.model('user', userSchema);
  const dbLocationModel = mongoose.models.location || mongoose.model('location', locationSchema);
  const listing = await dbListingModel.findOne({ _id: req.params.id }).populate('seller').populate({
    path: 'diningHalls',
    model: 'location',
  }).exec();
  if (!listing) {
    return res.status(404).json({ message: "Listing not found" });
  }
  return res.json(listing);
});

router.get("/api/listings/:id/purchases", (req, res) => {
  const purchases = purchaseData.filter((p) => p.listingId === req.params.id);
  return res.json(purchases);
});

router.post("/api/listings", async (req, res) => {
  const currUser = await getCurrentUser(req.headers.authorization);
  if (!currUser) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  console.log("Current user:", currUser);
  const result = createListingSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ message: errorMessage(result.error) });
  }
  const body = result.data;
  const inPerson = body.fulfillment === "in_person";
  const dbListingModel = mongoose.models.listing || mongoose.model('listing', listingSchema);
  let listing = new dbListingModel({
    fulfillment: body.fulfillment,
    seller: currUser._id,
    price: body.price,
    paymentMethods: body.paymentMethods,
    status: "active",
    createdAt: new Date().toISOString(),
    windows: body.windows,
    ...(inPerson
      ? {
        diningHalls: body.diningHallIds,
      }
      : { quantity: body.quantity }),
  });
  listing.save()
  return res.status(201).json(listing);
});

router.get("/api/me/listings", (req, res) => {
  const status = req.query.status;
  return res.json(
    listingData.filter(
      (l) => l.seller.id === currentUser.id && (!status || l.status === status),
    ),
  );
});

export default router;

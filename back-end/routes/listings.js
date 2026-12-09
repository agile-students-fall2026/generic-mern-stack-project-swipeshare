import express from "express";
import jwt from "jsonwebtoken";
import { mongoose } from "mongoose";
import { locations } from "../../shared/locations.js";
import { createListingSchema, errorMessage } from "../../shared/schemas.js";
import { currentUser, listingData, purchaseData } from "../data.js";
import { getCurrentUser } from "../lib/authhelper.js";
import {
  listingSchema,
  locationSchema,
  purchaseSchema,
  userSchema,
} from "../lib/db.js";

const router = express.Router();

router.get("/api/listings", async (req, res) => {
  const params = req.query;
  const listingsModel =
    mongoose.models.listing || mongoose.model("listing", listingSchema);
  const userModel = mongoose.models.user || mongoose.model("user", userSchema);
  const locationModel =
    mongoose.models.location || mongoose.model("location", locationSchema);

  const hallId = locations.find((l) => l.name === params.diningHall)?.id;
  if (hallId && req.query.from) {
    let listings = await listingsModel
      .find({
        diningHalls: hallId,
        "windows.end": {
          $gte: new Date(params.from),
        },
      })
      .populate("seller")
      .populate({
        path: "diningHalls",
        model: "location",
      })
      .exec();
    return res.json(listings);
  }

  if (hallId) {
    let listings = await listingsModel
      .find({
        diningHalls: hallId,
      })
      .populate("seller")
      .populate({
        path: "diningHalls",
        model: "location",
      })
      .exec();
    return res.json(listings);
  }

  if (req.query.from) {
    let listings = await listingsModel
      .find({
        "windows.end": {
          $gte: new Date(params.from),
        },
      })
      .populate("seller")
      .populate({
        path: "diningHalls",
        model: "location",
      })
      .exec();
    return res.json(listings);
  }

  let listings = await listingsModel
    .find()
    .populate("seller")
    .populate({
      path: "diningHalls",
      model: "location",
    })
    .exec();
  return res.json(listings);
});

router.get("/api/listings/:id", async (req, res) => {
  // const listing = listingData.find((l) => l.id === req.params.id);
  const dbListingModel =
    mongoose.models.listing || mongoose.model("listing", listingSchema);
  const dbUserModel =
    mongoose.models.user || mongoose.model("user", userSchema);
  const dbLocationModel =
    mongoose.models.location || mongoose.model("location", locationSchema);
  const listing = await dbListingModel
    .findOne({ _id: req.params.id })
    .populate("seller")
    .populate({
      path: "diningHalls",
      model: "location",
    })
    .exec();
  if (!listing) {
    return res.status(404).json({ message: "Listing not found" });
  }
  return res.json(listing);
});

router.get("/api/listings/:id/purchases", async (req, res) => {
  const dbPurchaseModel =
    mongoose.models.purchase || mongoose.model("purchase", purchaseSchema);
  const dbListingModel =
    mongoose.models.listing || mongoose.model("listing", listingSchema);
  const dbUserModel =
    mongoose.models.user || mongoose.model("user", userSchema);
  const purchases = await dbPurchaseModel
    .find({ listingId: req.params.id })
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
  return res.json(purchases);
});

router.post("/api/listings", async (req, res) => {
  const currUser = await getCurrentUser(req.headers.authorization);
  if (!currUser) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const result = createListingSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ message: errorMessage(result.error) });
  }
  const body = result.data;
  const inPerson = body.fulfillment === "in_person";
  const dbListingModel =
    mongoose.models.listing || mongoose.model("listing", listingSchema);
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
  await listing.save();
  return res.status(201).json(listing);
});

router.get("/api/me/listings", async (req, res) => {
  let user;
  try {
    user = await getCurrentUser(req.headers.authorization);
  } catch (e) {
    return res.status(403).json({ message: "Unauthorized" });
  }

  const dbListingModel =
    mongoose.models.listing || mongoose.model("listing", listingSchema);

  const locationModel =
    mongoose.models.location || mongoose.model("location", locationSchema);

  const mylistings = await dbListingModel
    .find({ seller: user._id })
    .populate({ path: "diningHalls", model: locationModel });

  return res.json(mylistings);
});

export default router;

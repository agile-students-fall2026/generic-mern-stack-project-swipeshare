import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { locations } from "../../shared/locations.js";
import { listingSchema, purchaseSchema } from "../lib/db.js";
import { User } from "../models/User.js";

const model = (name, schema) =>
  mongoose.models[name] || mongoose.model(name, schema);

export const unknownId = () => new mongoose.Types.ObjectId().toString();

export async function login(subId = "buyer") {
  const user = await User.create({
    subId,
    firstName: "Alex",
    lastInitial: "K",
    email: `${subId}@nyu.edu`,
    rating: null,
  });
  const token = jwt.sign({ userId: subId }, process.env.JWT_SECRET);
  return { user, auth: `Bearer ${token}` };
}

export function seedListing(seller, overrides = {}) {
  return model("listing", listingSchema).create({
    fulfillment: "in_person",
    seller: seller._id,
    price: 850,
    paymentMethods: ["venmo"],
    status: "active",
    createdAt: new Date(),
    diningHalls: [locations[0].id],
    windows: [
      {
        start: new Date(Date.now() + 3600000),
        end: new Date(Date.now() + 7200000),
      },
    ],
    ...overrides,
  });
}

export function seedPurchase(listing, buyer) {
  return model("purchase", purchaseSchema).create({
    listingId: listing._id,
    buyer: buyer._id,
    status: "pending",
    createdAt: new Date(),
  });
}

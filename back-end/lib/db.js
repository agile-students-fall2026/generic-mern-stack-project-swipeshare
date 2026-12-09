import mongoose from "mongoose";

function panic() {
  throw new Error("DB URL not set");
}

export async function connect() {
  const DB_URL = process.env.DB_URL;
  if (!DB_URL) panic();

  await mongoose.connect(DB_URL);
}

const purchaseSchema = new mongoose.Schema({
  listingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "listing",
  },
  buyer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "user",
  },
  diningHall: {
    type: String,
    ref: "location",
  },
  meetAt: Date,
  status: String,
  createdAt: Date,
});

const listingSchema = new mongoose.Schema({
  fulfillment: String,
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "user",
  },
  price: Number,
  quantity: Number,
  paymentMethods: [String],
  status: String,
  createdAt: Date,
  diningHalls: [
    {
      type: String,
      ref: "location",
    },
  ],
  windows: [
    {
      start: Date,
      end: Date,
    },
  ],
});

const userSchema = new mongoose.Schema({
  subId: String,
  firstName: String,
  lastInitial: String,
  email: String,
  avatarUrl: String,
  rating: Number,
  phone: String,
  lastLogin: Date,
});

const reviewSchema = new mongoose.Schema({
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "user",
  },
  target: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "user",
  },
  purchaseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "purchase",
  },
  rating: Number,
  comment: String,
  createdAt: Date,
});

const locationSchema = new mongoose.Schema({
  _id: String,
  name: String,
  street: String,
  detail: String,
  city: String,
  zip: String,
  lat: Number,
  lon: Number,
  image: String,
});

export {
  purchaseSchema,
  listingSchema,
  userSchema,
  reviewSchema,
  locationSchema,
};

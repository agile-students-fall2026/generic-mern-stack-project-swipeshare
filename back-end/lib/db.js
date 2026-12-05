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
  listingId: mongoose.Schema.Types.ObjectId,
  fulfillment: String,
  seller: mongoose.Schema.Types.ObjectId,
  buyer: mongoose.Schema.Types.ObjectId,
  price: Number,
  paymentMethods: [String],
  paymentInfo: String,
  diningHall: String,
  meetAt: Date,
  status: String,
  createdAt: Date,
});

const listingSchema = new mongoose.Schema({
  fulfillment: String,
  seller: mongoose.Schema.Types.ObjectId,
  price: Number,
  paymentMethods: [String],
  status: String,
  createdAt: Date,
  diningHalls: [String],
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
  lastLogin: Date,
});

const reviewSchema = new mongoose.Schema({
  author: mongoose.Schema.Types.ObjectId,
  target: mongoose.Schema.Types.ObjectId,
  purchase: mongoose.Schema.Types.ObjectId,
  rating: Number,
  comment: String,
  createdAt: Date,
});

export { purchaseSchema, listingSchema, userSchema, reviewSchema };
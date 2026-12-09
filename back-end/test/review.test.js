import { expect } from "chai";
import mongoose from "mongoose";
import request from "supertest";
import { app } from "../app.js";
import { login, seedListing, seedPurchase, unknownId } from "./helpers.js";

let auth;
let purchaseId;
let seller;
let buyer;

describe("POST /api/review", () => {
  beforeEach(async () => {
    seller = await login("seller");
    buyer = await login("buyer");
    const listing = await seedListing(seller.user);
    const purchase = await seedPurchase(listing, buyer.user);
    auth = buyer.auth;
    purchaseId = purchase.id;
  });

  it("401 without signing in", async () => {
    const res = await request(app).post("/api/review").send({ purchaseId });
    expect(res.status).to.equal(401);
  });

  it("400 on Empty", async () => {
    const res = await request(app)
      .post("/api/review")
      .set("Authorization", auth);
    expect(res.status).to.equal(400);
    expect(res.body.message).to.be.a("string");
  });

  it("only accepts POST", async () => {
    const res = await request(app).get("/api/review");
    expect(res.status).to.equal(404);
  });

  it("201 on valid review", async () => {
    const res = await request(app)
      .post("/api/review")
      .set("Authorization", auth)
      .send({
        purchaseId,
        rating: 5,
        comment: "Great product!",
      });
    expect(res.status).to.equal(201);
    expect(res.body).to.be.an("object");
  });

  it("201 on review without a comment", async () => {
    const res = await request(app)
      .post("/api/review")
      .set("Authorization", auth)
      .send({ purchaseId, rating: 0 });
    expect(res.status).to.equal(201);
  });

  for (const rating of [undefined, null, "5", 11, 4.5]) {
    it(`400 on rating ${JSON.stringify(rating)}`, async () => {
      const res = await request(app)
        .post("/api/review")
        .set("Authorization", auth)
        .send({ purchaseId: "purchase1", rating });
      expect(res.status).to.equal(400);
      expect(res.body.message).to.be.a("string");
    });
  }

  it("201 on rating -1 (no star)", async () => {
    const res = await request(app)
      .post("/api/review")
      .set("Authorization", auth)
      .send({ purchaseId, rating: -1 });
    expect(res.status).to.equal(201);
  });

  it("buyer's review targets the seller", async () => {
    const res = await request(app)
      .post("/api/review")
      .set("Authorization", buyer.auth)
      .send({ purchaseId, rating: 8 });
    expect(res.status).to.equal(201);
    const review = await mongoose.connection
      .collection("reviews")
      .findOne({ purchaseId: new mongoose.Types.ObjectId(purchaseId) });
    expect(review.target.toString()).to.equal(seller.user.id);
  });

  it("seller's review targets the buyer", async () => {
    const res = await request(app)
      .post("/api/review")
      .set("Authorization", seller.auth)
      .send({ purchaseId, rating: 8 });
    expect(res.status).to.equal(201);
    const review = await mongoose.connection
      .collection("reviews")
      .findOne({ purchaseId: new mongoose.Types.ObjectId(purchaseId) });
    expect(review.target.toString()).to.equal(buyer.user.id);
  });

  it("404 for an unknown purchase", async () => {
    const res = await request(app)
      .post("/api/review")
      .set("Authorization", auth)
      .send({ purchaseId: unknownId(), rating: 8 });
    expect(res.status).to.equal(404);
  });

  it("404 for a malformed purchase id", async () => {
    const res = await request(app)
      .post("/api/review")
      .set("Authorization", auth)
      .send({ purchaseId: "purchase1", rating: 8 });
    expect(res.status).to.equal(404);
  });

  it("403 when not the buyer or seller", async () => {
    const stranger = await login("stranger");
    const res = await request(app)
      .post("/api/review")
      .set("Authorization", stranger.auth)
      .send({ purchaseId, rating: 8 });
    expect(res.status).to.equal(403);
  });
});

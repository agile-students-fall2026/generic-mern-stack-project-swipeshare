import { expect } from "chai";
import mongoose from "mongoose";
import request from "supertest";
import { locations } from "../../shared/locations.js";
import { app } from "../app.js";
import { login, seedListing, unknownId } from "./helpers.js";

let seller;
let buyer;

const buy = (listingId, auth = buyer.auth) =>
  request(app)
    .post("/api/purchases")
    .set("Authorization", auth)
    .send({ listingId });

const listingNow = (id) =>
  mongoose.connection
    .collection("listings")
    .findOne({ _id: new mongoose.Types.ObjectId(id) });

describe("POST /api/purchases (create)", () => {
  beforeEach(async () => {
    seller = await login("seller");
    buyer = await login("buyer");
  });

  it("201 with the purchase, and the in-person listing is sold", async () => {
    const listing = await seedListing(seller.user);
    const res = await buy(listing.id);

    expect(res.status).to.equal(201);
    expect(res.body).to.include({ status: "pending", price: listing.price });
    expect(res.body.seller._id).to.equal(seller.user.id);
    expect((await listingNow(listing.id)).status).to.equal("sold");
  });

  it("409 when the in-person listing is already sold", async () => {
    const listing = await seedListing(seller.user);
    await buy(listing.id);
    const other = await login("other-buyer");

    const res = await buy(listing.id, other.auth);
    expect(res.status).to.equal(409);
    expect(res.body.message).to.equal("Listing is no longer available");
  });

  it("takes one swipe off an online listing until none are left", async () => {
    const listing = await seedListing(seller.user, {
      fulfillment: "online",
      diningHalls: [],
      quantity: 2,
    });

    expect((await buy(listing.id)).status).to.equal(201);
    let now = await listingNow(listing.id);
    expect(now).to.include({ quantity: 1, status: "active" });

    expect((await buy(listing.id)).status).to.equal(201);
    now = await listingNow(listing.id);
    expect(now).to.include({ quantity: 0, status: "sold" });

    expect((await buy(listing.id)).status).to.equal(409);
  });

  it("cancelling puts the swipe back on the market", async () => {
    const listing = await seedListing(seller.user);
    const { body } = await buy(listing.id);

    const res = await request(app)
      .post(`/api/purchases/${body._id}/cancel`)
      .set("Authorization", buyer.auth);
    expect(res.status).to.equal(200);
    expect((await listingNow(listing.id)).status).to.equal("active");
  });

  it("cancelling gives an online listing its swipe back", async () => {
    const listing = await seedListing(seller.user, {
      fulfillment: "online",
      diningHalls: [],
      quantity: 1,
    });
    const { body } = await buy(listing.id);

    await request(app)
      .post(`/api/purchases/${body._id}/cancel`)
      .set("Authorization", seller.auth);
    expect(await listingNow(listing.id)).to.include({
      quantity: 1,
      status: "active",
    });
  });

  it("403 when buying your own listing", async () => {
    const listing = await seedListing(seller.user);
    const res = await buy(listing.id, seller.auth);
    expect(res.status).to.equal(403);
    expect(res.body.message).to.equal("You can't buy your own listing");
    expect((await listingNow(listing.id)).status).to.equal("active");
  });

  it("409 when every window has ended", async () => {
    const listing = await seedListing(seller.user, {
      windows: [
        {
          start: new Date(Date.now() - 7200000),
          end: new Date(Date.now() - 3600000),
        },
      ],
    });
    const res = await buy(listing.id);
    expect(res.status).to.equal(409);
    expect((await listingNow(listing.id)).status).to.equal("active");
  });

  it("201 with a hall and time from the listing", async () => {
    const listing = await seedListing(seller.user);
    const res = await request(app)
      .post("/api/purchases")
      .set("Authorization", buyer.auth)
      .send({
        listingId: listing.id,
        diningHallId: locations[0].id,
        meetAt: new Date(Date.now() + 5400000).toISOString(),
      });
    expect(res.status).to.equal(201);
  });

  it("400 for a hall the listing doesn't offer", async () => {
    const listing = await seedListing(seller.user);
    const res = await request(app)
      .post("/api/purchases")
      .set("Authorization", buyer.auth)
      .send({ listingId: listing.id, diningHallId: locations[1].id });
    expect(res.status).to.equal(400);
    expect((await listingNow(listing.id)).status).to.equal("active");
  });

  it("400 for a meet time outside the listing's windows", async () => {
    const listing = await seedListing(seller.user);
    const res = await request(app)
      .post("/api/purchases")
      .set("Authorization", buyer.auth)
      .send({
        listingId: listing.id,
        meetAt: new Date(Date.now() + 86400000).toISOString(),
      });
    expect(res.status).to.equal(400);
    expect((await listingNow(listing.id)).status).to.equal("active");
  });

  it("404 for an unknown listing", async () => {
    const res = await buy(unknownId());
    expect(res.status).to.equal(404);
    expect(res.body.message).to.equal("Listing not found");
  });

  it("404 for a malformed listing id", async () => {
    const res = await buy("not-an-id");
    expect(res.status).to.equal(404);
    expect(res.body.message).to.equal("Listing not found");
  });

  it("400 without a listingId", async () => {
    const res = await request(app)
      .post("/api/purchases")
      .set("Authorization", buyer.auth)
      .send({});
    expect(res.status).to.equal(400);
    expect(res.body.message).to.be.a("string").with.lengthOf.above(0);
  });

  it("401 without signing in", async () => {
    const listing = await seedListing(seller.user);
    const res = await request(app)
      .post("/api/purchases")
      .send({ listingId: listing.id });
    expect(res.status).to.equal(401);
  });
});

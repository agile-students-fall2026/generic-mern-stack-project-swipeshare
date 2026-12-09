import { expect } from "chai";
import request from "supertest";
import { app } from "../app.js";
import { login, seedListing, seedPurchase, unknownId } from "./helpers.js";

let listing;
let purchase;
let unsoldListing;
let seller;
let buyer;

const expectNotFound = (res) => {
  expect(res.status).to.equal(404);
  expect(res.body.message).to.be.a("string").with.lengthOf.above(0);
};

describe("Sale Flow", () => {
  beforeEach(async () => {
    seller = await login("seller");
    buyer = await login("buyer");
    listing = await seedListing(seller.user);
    unsoldListing = await seedListing(seller.user);
    purchase = await seedPurchase(listing, buyer.user);
  });

  describe("GET /api/listings/:id", () => {
    it("returns the listing", async () => {
      const res = await request(app).get(`/api/listings/${listing.id}`);

      expect(res.status).to.equal(200);
      expect(res.type).to.equal("application/json");
      expect(res.body).to.include({
        _id: listing.id,
        fulfillment: listing.fulfillment,
        price: listing.price,
        status: listing.status,
      });
    });

    it("returns the fields the page renders", async () => {
      const res = await request(app).get(`/api/listings/${listing.id}`);

      expect(res.body).to.include.keys(
        "_id",
        "fulfillment",
        "price",
        "paymentMethods",
        "status",
        "windows",
        "seller",
      );
    });

    it("returns 404 for an unknown id", async () => {
      expectNotFound(await request(app).get(`/api/listings/${unknownId()}`));
    });

    it("returns 404 for a malformed id", async () => {
      expectNotFound(await request(app).get("/api/listings/not-an-id"));
    });
  });

  describe("GET /api/listings/:id/purchases", () => {
    const getPurchases = (id, auth = seller.auth) =>
      request(app)
        .get(`/api/listings/${id}/purchases`)
        .set("Authorization", auth);

    it("returns the purchases made on the listing", async () => {
      const res = await getPurchases(listing.id);

      expect(res.status).to.equal(200);
      expect(res.body).to.be.an("array").with.lengthOf.above(0);
      expect(res.body.map((p) => p._id)).to.include(purchase.id);
      for (const p of res.body) {
        expect(p.listingId._id).to.equal(listing.id);
      }
    });

    it("returns [] for a listing nobody has bought", async () => {
      const res = await getPurchases(unsoldListing.id);

      expect(res.status).to.equal(200);
      expect(res.body).to.deep.equal([]);
    });

    it("returns the newest purchase first", async () => {
      const newer = await seedPurchase(listing, buyer.user);
      newer.createdAt = new Date(Date.now() + 60000);
      await newer.save();

      const res = await getPurchases(listing.id);

      expect(res.body.map((p) => p._id)).to.deep.equal([newer.id, purchase.id]);
    });

    it("returns 401 without signing in", async () => {
      const res = await request(app).get(
        `/api/listings/${listing.id}/purchases`,
      );
      expect(res.status).to.equal(401);
    });

    it("returns 404 to the buyer", async () => {
      expectNotFound(await getPurchases(listing.id, buyer.auth));
    });

    it("returns 404 for an unknown id", async () => {
      expectNotFound(await getPurchases(unknownId()));
    });

    it("returns 404 for a malformed id", async () => {
      expectNotFound(await getPurchases("not-an-id"));
    });
  });

  describe("GET /api/purchases/:id", () => {
    const getPurchase = (id, auth) =>
      request(app).get(`/api/purchases/${id}`).set("Authorization", auth);

    it("returns the purchase to the buyer", async () => {
      const res = await getPurchase(purchase.id, buyer.auth);
      expect(res.status).to.equal(200);
      expect(res.body._id).to.equal(purchase.id);
    });

    it("returns the purchase to the seller", async () => {
      const res = await getPurchase(purchase.id, seller.auth);
      expect(res.status).to.equal(200);
      expect(res.body.listingId.seller._id).to.equal(seller.user.id);
    });

    it("returns 401 without signing in", async () => {
      const res = await request(app).get(`/api/purchases/${purchase.id}`);
      expect(res.status).to.equal(401);
    });

    it("returns 404 to someone else", async () => {
      const stranger = await login("stranger");
      expectNotFound(await getPurchase(purchase.id, stranger.auth));
    });

    it("returns 404 for a malformed id", async () => {
      expectNotFound(await getPurchase("not-an-id", buyer.auth));
    });
  });

  for (const [action, status] of [
    ["complete", "completed"],
    ["cancel", "cancelled"],
  ]) {
    describe(`POST /api/purchases/:id/${action}`, () => {
      const post = (id, auth) =>
        request(app)
          .post(`/api/purchases/${id}/${action}`)
          .set("Authorization", auth);

      it(`returns the purchase with status ${status}`, async () => {
        const res = await post(purchase.id, seller.auth);

        expect(res.status).to.equal(200);
        expect(res.body).to.include({
          _id: purchase.id,
          listingId: listing.id,
          status,
        });
      });

      it("lets the buyer do it too", async () => {
        const res = await post(purchase.id, buyer.auth);
        expect(res.status).to.equal(200);
        expect(res.body.status).to.equal(status);
      });

      it("returns 401 without signing in", async () => {
        const res = await request(app).post(
          `/api/purchases/${purchase.id}/${action}`,
        );
        expect(res.status).to.equal(401);
      });

      it("returns 404 to someone else and leaves the purchase pending", async () => {
        const stranger = await login("stranger");
        expectNotFound(await post(purchase.id, stranger.auth));

        const res = await post(purchase.id, buyer.auth);
        expect(res.status).to.equal(200);
      });

      it("returns 409 once the purchase is no longer pending", async () => {
        await post(purchase.id, seller.auth);
        const res = await post(purchase.id, seller.auth);
        expect(res.status).to.equal(409);
        expect(res.body.message).to.equal(`Purchase is already ${status}`);
      });

      it("returns 404 for an unknown id", async () => {
        expectNotFound(await post(unknownId(), seller.auth));
      });

      it("returns 404 for a malformed id", async () => {
        expectNotFound(await post("not-an-id", seller.auth));
      });
    });
  }
});

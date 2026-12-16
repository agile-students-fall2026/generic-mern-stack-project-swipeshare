import { expect } from "chai";
import request from "supertest";
import { app } from "../app.js";
import { login, seedListing, unknownId } from "./helpers.js";

let auth;

const createPurchase = async () => {
  const { user } = await login("seller");
  const { auth: token } = await login();
  auth = token;
  const listing = await seedListing(user);
  const res = await request(app)
    .post("/api/purchases")
    .set("Authorization", auth)
    .send({ listingId: listing.id });
  return res.body._id;
};

describe("POST /api/purchases/:id/complete", () => {
  it("404 on invalid ID", async () => {
    ({ auth } = await login());
    const res = await request(app)
      .post(`/api/purchases/${unknownId()}/complete`)
      .set("Authorization", auth);
    expect(res.status).to.equal(404);
    expect(res.body.message).to.be.a("string");
    expect(res.body.message).to.equal("Purchase not found");
  });

  it("only accepts POST", async () => {
    const purchaseId = await createPurchase();
    const res = await request(app).get(`/api/purchases/${purchaseId}/complete`);
    expect(res.status).to.equal(404);
  });

  it("200 OK on valid ID", async () => {
    const purchaseId = await createPurchase();
    const res = await request(app)
      .post(`/api/purchases/${purchaseId}/complete`)
      .set("Authorization", auth);
    expect(res.status).to.equal(200);
    expect(res.body.status).to.equal("completed");
  });
});

describe("POST /api/purchases/:id/cancel", () => {
  it("404 on invalid ID", async () => {
    ({ auth } = await login());
    const res = await request(app)
      .post(`/api/purchases/${unknownId()}/cancel`)
      .set("Authorization", auth);
    expect(res.status).to.equal(404);
    expect(res.body.message).to.be.a("string");
    expect(res.body.message).to.equal("Purchase not found");
  });

  it("only accepts POST", async () => {
    const purchaseId = await createPurchase();
    const res = await request(app).get(`/api/purchases/${purchaseId}/cancel`);
    expect(res.status).to.equal(404);
  });

  it("200 OK on valid ID", async () => {
    const purchaseId = await createPurchase();
    const res = await request(app)
      .post(`/api/purchases/${purchaseId}/cancel`)
      .set("Authorization", auth);
    expect(res.status).to.equal(200);
    expect(res.body.status).to.equal("cancelled");
  });
});

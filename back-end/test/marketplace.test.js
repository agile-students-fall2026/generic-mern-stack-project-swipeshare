import { expect } from "chai";
import request from "supertest";
import { app } from "../app.js";
import { login, seedListing } from "./helpers.js";

describe("GET /api/listings", () => {
  beforeEach(async () => {
    const { user } = await login();
    await seedListing(user);
    await seedListing(user, { fulfillment: "online", diningHalls: [] });
  });

  it("returns every listing without filters", async () => {
    const res = await request(app).get("/api/listings");
    expect(res.status).to.equal(200);
    expect(res.body).to.have.lengthOf(2);
  });

  it("returns a non-empty subset with filters", async () => {
    const res = await request(app).get("/api/listings?fulfillment=online");
    expect(res.status).to.equal(200);
    expect(res.body).to.be.an("array").with.lengthOf(1);
  });
});

describe("POST /api/purchases", () => {
  it("returns 201 with a purchase", async () => {
    const { user, auth } = await login();
    const listing = await seedListing(user);
    const res = await request(app)
      .post("/api/purchases")
      .set("Authorization", auth)
      .send({ listingId: listing.id });
    expect(res.status).to.equal(201);
    expect(res.body).to.have.property("_id");
  });
});

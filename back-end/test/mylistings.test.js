import { expect } from "chai";
import request from "supertest";
import { app } from "../app.js";
import { login, seedListing } from "./helpers.js";

describe("GET /api/me/listings", () => {
  it("only returns the current user's listings", async () => {
    const { user, auth } = await login("seller");
    const { user: other } = await login("other");
    await seedListing(user);
    await seedListing(other);

    const res = await request(app)
      .get("/api/me/listings")
      .set("Authorization", auth);
    expect(res.status).to.equal(200);
    expect(res.body).to.have.lengthOf(1);
    expect(res.body[0].seller).to.equal(user.id);
  });
});

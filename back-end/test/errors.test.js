import { expect } from "chai";
import request from "supertest";
import { app } from "../app.js";

describe("JSON error responses", () => {
  it("404 with JSON for an unknown API path", async () => {
    const res = await request(app).get("/api/does-not-exist");
    expect(res.status).to.equal(404);
    expect(res.type).to.equal("application/json");
    expect(res.body.message).to.be.a("string").with.lengthOf.above(0);
  });

  it("404 with JSON for a known path with the wrong method", async () => {
    const res = await request(app).delete("/api/listings");
    expect(res.status).to.equal(404);
    expect(res.type).to.equal("application/json");
  });

  it("400 with JSON for a malformed JSON body", async () => {
    const res = await request(app)
      .post("/api/listings")
      .set("Content-Type", "application/json")
      .send("{ not json");
    expect(res.status).to.equal(400);
    expect(res.type).to.equal("application/json");
    expect(res.body.message).to.equal("Request body must be valid JSON");
  });
});

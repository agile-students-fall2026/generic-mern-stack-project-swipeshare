import { expect } from "chai";
import request from "supertest";
import { app } from "../app.js";
import { saveGoogleUser, User } from "../models/User.js";
import { login } from "./helpers.js";

// We can't sign in with a real Google account in tests,
// so these check that bad requests get turned away.
describe("POST /api/auth/login", () => {
  it("returns 400 without a Google credential", async () => {
    const res = await request(app).post("/api/auth/login").send({});
    expect(res.status).to.equal(400);
    expect(res.body.message).to.be.a("string");
  });

  it("returns 400 when the credential is empty or not a string", async () => {
    for (const credential of ["", 123]) {
      const res = await request(app)
        .post("/api/auth/login")
        .send({ credential });
      expect(res.status).to.equal(400);
      expect(res.body.message).to.equal("Missing Google credential");
    }
  });

  it("returns 401 for a fake Google credential", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ credential: "not-a-real-token" });
    expect(res.status).to.equal(401);
  });

  it("only accepts POST", async () => {
    const res = await request(app).get("/api/auth/login");
    expect(res.status).to.equal(404);
  });
});

describe("saveGoogleUser", () => {
  const profile = {
    sub: "google-123",
    email: "alex@nyu.edu",
    given_name: "Alex",
    family_name: "Kim",
    picture: "https://example.com/alex.png",
  };

  it("creates a new user the first time", async () => {
    const user = await saveGoogleUser(profile);
    expect(user.subId).to.equal("google-123");
    expect(user.firstName).to.equal("Alex");
    expect(user.lastInitial).to.equal("K");
    expect(user.rating).to.equal(null);
  });

  it("updates the same user on later logins instead of making a copy", async () => {
    const first = await saveGoogleUser(profile);
    const second = await saveGoogleUser({
      ...profile,
      given_name: "Alexander",
    });
    expect(second.id).to.equal(first.id);
    expect(second.firstName).to.equal("Alexander");
    expect(await User.countDocuments({ subId: "google-123" })).to.equal(1);
  });
});

describe("GET /api/me", () => {
  it("returns the current user", async () => {
    const { user, auth } = await login();
    const res = await request(app).get("/api/me").set("Authorization", auth);
    expect(res.status).to.equal(200);
    expect(res.body._id).to.equal(user.id);
  });

  it("returns 401 without a token", async () => {
    const res = await request(app).get("/api/me");
    expect(res.status).to.equal(401);
  });

  it("returns 401 for a fake token", async () => {
    const res = await request(app)
      .get("/api/me")
      .set("Authorization", "Bearer not-a-real-token");
    expect(res.status).to.equal(401);
  });

  it("returns 401 if the user no longer exists", async () => {
    const { user, auth } = await login();
    await User.deleteOne({ _id: user._id });
    const res = await request(app).get("/api/me").set("Authorization", auth);
    expect(res.status).to.equal(401);
  });
});

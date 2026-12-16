import { expect } from "chai";
import request from "supertest";
import { locations } from "../../shared/locations.js";
import { app } from "../app.js";
import { login, seedListing } from "./helpers.js";

describe("GET /api/listings", () => {
  let user;
  let inPerson;
  let online;

  beforeEach(async () => {
    ({ user } = await login());
    inPerson = await seedListing(user);
    online = await seedListing(user, {
      fulfillment: "online",
      diningHalls: [],
      quantity: 1,
    });
  });

  const ids = (res) => res.body.map((l) => l._id).sort();
  const get = (query) => request(app).get("/api/listings").query(query);

  it("returns every listing without filters", async () => {
    const res = await request(app).get("/api/listings");
    expect(res.status).to.equal(200);
    expect(res.body).to.have.lengthOf(2);
  });

  it("leaves out listings that are not active", async () => {
    await seedListing(user, { status: "sold" });
    await seedListing(user, { status: "expired" });
    const res = await get({});
    expect(ids(res)).to.deep.equal([inPerson.id, online.id].sort());
  });

  it("leaves out listings whose windows have all ended", async () => {
    await seedListing(user, {
      windows: [
        {
          start: new Date(Date.now() - 7200000),
          end: new Date(Date.now() - 3600000),
        },
      ],
    });
    const res = await get({});
    expect(ids(res)).to.deep.equal([inPerson.id, online.id].sort());
  });

  it("filters by fulfillment", async () => {
    const res = await get({ fulfillment: "online" });
    expect(ids(res)).to.deep.equal([online.id]);
  });

  it("diningHall narrows in-person listings but keeps online ones", async () => {
    const elsewhere = locations.find((l) => l.id !== locations[0].id);
    const res = await get({ diningHall: elsewhere.name });
    expect(ids(res)).to.deep.equal([online.id]);

    const here = await get({ diningHall: locations[0].name });
    expect(ids(here)).to.deep.equal([inPerson.id, online.id].sort());
  });

  it("from and to keep listings with a window in that range", async () => {
    const later = new Date(Date.now() + 3 * 3600000).toISOString();
    expect(ids(await get({ from: later }))).to.deep.equal([]);

    const soon = new Date(Date.now() + 30 * 60000).toISOString();
    expect(ids(await get({ to: soon }))).to.deep.equal([]);

    const inWindow = new Date(Date.now() + 90 * 60000).toISOString();
    expect(ids(await get({ from: inWindow, to: inWindow }))).to.have.lengthOf(
      2,
    );
  });

  it("a past from does not bring back listings that have ended", async () => {
    await seedListing(user, {
      windows: [
        {
          start: new Date(Date.now() - 7200000),
          end: new Date(Date.now() - 3600000),
        },
      ],
    });
    const lastWeek = new Date(Date.now() - 7 * 86400000).toISOString();
    expect(ids(await get({ from: lastWeek }))).to.deep.equal(
      [inPerson.id, online.id].sort(),
    );
  });

  for (const query of [
    { fulfillment: "delivery" },
    { diningHall: "Nowhere Hall" },
    { from: "not-a-date" },
    { to: "tomorrow-ish" },
  ]) {
    it(`400 on ${JSON.stringify(query)}`, async () => {
      const res = await get(query);
      expect(res.status).to.equal(400);
      expect(res.body.message).to.be.a("string").with.lengthOf.above(0);
    });
  }
});

describe("POST /api/purchases", () => {
  it("returns 201 with a purchase", async () => {
    const { user } = await login("seller");
    const { auth } = await login();
    const listing = await seedListing(user);
    const res = await request(app)
      .post("/api/purchases")
      .set("Authorization", auth)
      .send({ listingId: listing.id });
    expect(res.status).to.equal(201);
    expect(res.body).to.have.property("_id");
  });
});

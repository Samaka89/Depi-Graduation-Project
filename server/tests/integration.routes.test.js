import { describe, it, before, after, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import User from "../src/models/User.js";
import Address from "../src/models/Address.js";
import Pickup from "../src/models/Pickup.js";
import Pricing from "../src/models/Pricing.js";
import Notification from "../src/models/Notification.js";
import { BinRequest, Driver } from "../src/models/Operations.js";
import { config } from "../src/config.js";
import app from "../src/server.js";

let server;
let baseUrl;

describe("Integration: Express HTTP Pipeline & Routes", () => {
  before(async () => {
    Object.defineProperty(mongoose.connection, "readyState", {
      value: 1,
      configurable: true,
      writable: true,
    });
    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  afterEach(() => {
    mock.restoreAll();
  });

  it("GET /api/health returns 200 OK with Helmet security headers", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.status, "ok");
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.ok(res.headers.get("x-frame-options"));
  });

  it("GET /api/unknown-endpoint returns JSON 404 from fallback handler", async () => {
    const res = await fetch(`${baseUrl}/api/non-existent-endpoint`);
    const body = await res.json();

    assert.equal(res.status, 404);
    assert.equal(body.message, "Endpoint not found.");
  });

  it("GET /api/pickups rejects unauthenticated requests with 401", async () => {
    const res = await fetch(`${baseUrl}/api/pickups`);
    assert.equal(res.status, 401);
  });

  it("Customer HTTP flow: authenticated POST /api/bin-requests saves snapshot total via Express", async () => {
    const userDoc = { _id: "u100", name: "Youssef", role: "customer", status: "active" };
    const token = jwt.sign({ sub: "u100", role: "customer" }, config.jwtSecret);

    mock.method(User, "findById", async () => userDoc);
    mock.method(Pricing, "findOne", () => ({
      lean: async () => ({
        binPrices: { Small: 10, Medium: 18, Large: 25, Smart: 45 },
        pickupRatePerKg: 2,
      }),
    }));
    mock.method(Address, "findOne", async () => ({ _id: "addr1", street: "Zamalek", city: "Cairo" }));
    mock.method(BinRequest, "create", async (doc) => ({ _id: "br1", requestCode: "BN-777", ...doc }));
    mock.method(Notification, "create", async (n) => n);

    const res = await fetch(`${baseUrl}/api/bin-requests`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        address: "addr1",
        items: [{ binType: "Smart", quantity: 2 }],
        deliveryDate: "2026-12-28",
        deliveryTime: "Morning",
      }),
    });
    const body = await res.json();

    assert.equal(res.status, 201);
    assert.equal(body.request.totalPrice, 90);
    assert.equal(body.request.requestCode, "BN-777");
  });

  it("Admin HTTP guard: blocks customer JWT on /api/admin/dashboard with 403 and allows admin JWT", async () => {
    const custToken = jwt.sign({ sub: "u1", role: "customer" }, config.jwtSecret);
    mock.method(User, "findById", async () => ({ _id: "u1", role: "customer", status: "active" }));

    const forbiddenRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${custToken}` },
    });
    assert.equal(forbiddenRes.status, 403);

    mock.restoreAll();
    const adminToken = jwt.sign({ sub: "a1", role: "admin" }, config.jwtSecret);
    mock.method(User, "findById", async () => ({ _id: "a1", name: "Admin", role: "admin", status: "active" }));
    mock.method(User, "countDocuments", async () => 12);
    mock.method(Driver, "countDocuments", async () => 4);
    mock.method(Pickup, "find", () => ({
      populate() { return this; },
      sort() { return this; },
      lean: async () => [],
    }));

    const okRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const body = await okRes.json();

    assert.equal(okRes.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.kpis.totalUsers, 12);
  });
});

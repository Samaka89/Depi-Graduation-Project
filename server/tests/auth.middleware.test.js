import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import User from "../src/models/User.js";
import { config } from "../src/config.js";
import { requireAuth, requireAdminAuth } from "../src/middleware/auth.js";
import { createMockRes } from "./testUtils.js";

describe("Middleware: requireAuth & requireAdminAuth", () => {
  afterEach((t) => {
    t?.mock?.restoreAll?.();
  });

  it("requireAuth returns 401 when no token is provided", async () => {
    const req = { cookies: {}, headers: {} };
    const res = createMockRes();
    let nextCalled = false;

    await requireAuth(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.message, "Authentication required.");
  });

  it("requireAuth attaches req.user and invokes next() for an active Bearer token", async (t) => {
    const fakeUser = { _id: "u123", name: "Sara", role: "customer", status: "active" };
    t.mock.method(User, "findById", async () => fakeUser);

    const token = jwt.sign({ sub: "u123", role: "customer" }, config.jwtSecret);
    const req = { cookies: {}, headers: { authorization: `Bearer ${token}` } };
    const res = createMockRes();
    let nextCalled = false;

    await requireAuth(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(req.user, fakeUser);
  });

  it("requireAuth blocks suspended users with 403", async (t) => {
    t.mock.method(User, "findById", async () => ({
      _id: "u123",
      role: "customer",
      status: "suspended",
    }));

    const token = jwt.sign({ sub: "u123", role: "customer" }, config.jwtSecret);
    const req = { cookies: { user_token: token }, headers: {} };
    const res = createMockRes();

    await requireAuth(req, res, () => {});
    assert.equal(res.statusCode, 403);
    assert.equal(res.body.message, "Your account is suspended.");
  });

  it("requireAdminAuth rejects non-admin customer tokens with 403", async (t) => {
    t.mock.method(User, "findById", async () => ({
      _id: "u123",
      role: "customer",
      status: "active",
    }));

    const token = jwt.sign({ sub: "u123", role: "customer" }, config.jwtSecret);
    const req = { cookies: { admin_token: token }, headers: {} };
    const res = createMockRes();

    await requireAdminAuth(req, res, () => {});
    assert.equal(res.statusCode, 403);
    assert.equal(res.body.message, "Administrator access required.");
  });

  it("requireAdminAuth sets req.admin and invokes next() for active admins", async (t) => {
    const admin = { _id: "a1", name: "Admin", role: "admin", status: "active" };
    t.mock.method(User, "findById", async () => admin);

    const token = jwt.sign({ sub: "a1", role: "admin" }, config.jwtSecret);
    const req = { cookies: { admin_token: token }, headers: {} };
    const res = createMockRes();
    let nextCalled = false;

    await requireAdminAuth(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(req.admin, admin);
  });

  it("requireAuth rejects stale tokens whose tokenVersion or iat predates a password change", async (t) => {
    t.mock.method(User, "findById", async () => ({
      _id: "u123",
      role: "customer",
      status: "active",
      tokenVersion: 2,
    }));

    const oldToken = jwt.sign({ sub: "u123", role: "customer", tv: 1 }, config.jwtSecret);
    const res1 = createMockRes();
    let nextCalled = false;
    await requireAuth(
      { cookies: {}, headers: { authorization: `Bearer ${oldToken}` } },
      res1,
      () => {
        nextCalled = true;
      }
    );
    assert.equal(nextCalled, false);
    assert.equal(res1.statusCode, 401);

    t.mock.restoreAll();
    t.mock.method(User, "findById", async () => ({
      _id: "u123",
      role: "customer",
      status: "active",
      tokenVersion: 1,
      passwordChangedAt: new Date(Date.now() + 60_000),
    }));
    const tokenBeforeChange = jwt.sign({ sub: "u123", role: "customer", tv: 1 }, config.jwtSecret);
    const res2 = createMockRes();
    await requireAuth(
      { cookies: {}, headers: { authorization: `Bearer ${tokenBeforeChange}` } },
      res2,
      () => {
        nextCalled = true;
      }
    );
    assert.equal(nextCalled, false);
    assert.equal(res2.statusCode, 401);
  });
});

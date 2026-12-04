import { describe, it, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config } from "../src/config.js";
import User from "../src/models/User.js";
import Address from "../src/models/Address.js";
import Pickup from "../src/models/Pickup.js";
import Notification from "../src/models/Notification.js";
import RewardTransaction from "../src/models/RewardTransaction.js";
import Pricing from "../src/models/Pricing.js";
import { BinRequest } from "../src/models/Operations.js";
import { register, login, logout, adminLogout, updateMe, verifyEmailChange } from "../src/controllers/authController.js";
import { createAddress, deleteAddress } from "../src/controllers/addressesController.js";
import { createPickup, cancelPickup } from "../src/controllers/pickupsController.js";
import { createBinRequest, cancelBinRequest } from "../src/controllers/binRequestsController.js";
import { redeemReward } from "../src/controllers/rewardsController.js";
import {
  updatePickupRate,
  updatePickupStatus,
  awardPickupPoints,
} from "../src/controllers/admin/pickupsController.js";
import {
  updateBinPrices,
  updateUserStatus,
} from "../src/controllers/admin/operationsController.js";
import { createMockRes } from "./testUtils.js";

const noopNext = () => {};

describe("Controllers: Auth, Customer & Admin", () => {
  afterEach(() => {
    mock.restoreAll();
  });

  // ── Auth Controller ─────────────────────────────────────
  it("register rejects weak passwords with 400", async () => {
    const req = {
      body: { name: "Ali", email: "ali@example.com", password: "weak", confirmPassword: "weak" },
    };
    const res = createMockRes();
    await register(req, res, noopNext);
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /8\+ chars/);
  });

  it("register creates unverified user and returns 6-digit verifyCode when mailer is off", async () => {
    mock.method(User, "findOne", async () => null);
    mock.method(User, "create", async (doc) => ({
      ...doc,
      _id: "u-new",
      email: doc.email,
      name: doc.name,
    }));

    const req = {
      body: {
        name: "Ali",
        email: "Ali@Example.com",
        password: "Password1",
        confirmPassword: "Password1",
      },
    };
    const res = createMockRes();
    await register(req, res, noopNext);

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.requiresVerification, true);
    assert.equal(res.body.email, "ali@example.com");
    assert.match(res.body.verifyCode, /^\d{6}$/);
  });

  it("login blocks admin accounts from customer endpoint with 401", async () => {
    const hash = await bcrypt.hash("AdminPass1", 4);
    mock.method(User, "findOne", () => ({
      select: async () => ({ _id: "a1", role: "admin", passwordHash: hash }),
    }));

    const req = { body: { email: "admin@example.com", password: "AdminPass1" } };
    const res = createMockRes();
    await login(req, res, noopNext);
    assert.equal(res.statusCode, 401);
  });

  it("login issues JWT and sets user_token cookie for valid verified customer", async () => {
    const hash = await bcrypt.hash("UserPass1", 4);
    mock.method(User, "findOne", () => ({
      select: async () => ({
        _id: "u1",
        name: "Mona",
        email: "mona@example.com",
        phone: "010",
        points: 50,
        role: "customer",
        status: "active",
        isVerified: true,
        passwordHash: hash,
      }),
    }));

    const req = { body: { email: "mona@example.com", password: "UserPass1" } };
    const res = createMockRes();
    await login(req, res, noopNext);

    assert.equal(res.statusCode, 200);
    assert.ok(res.body.token);
    assert.ok(res.cookies.user_token);
  });

  it("logout & adminLogout clear respective cookies and revoke Bearer tokenVersion", async () => {
    let updatedArgs = null;
    mock.method(User, "findByIdAndUpdate", async (...args) => {
      updatedArgs = args;
      return {};
    });

    const token = jwt.sign({ sub: "u99", role: "customer", tv: 0 }, config.jwtSecret);
    const res1 = createMockRes();
    await logout({ cookies: {}, headers: { authorization: `Bearer ${token}` } }, res1, noopNext);
    assert.equal(res1.clearedCookies[0].name, "user_token");
    assert.equal(updatedArgs[0], "u99");
    assert.deepEqual(updatedArgs[1], { $inc: { tokenVersion: 1 } });

    const res2 = createMockRes();
    await adminLogout({}, res2, noopNext);
    assert.equal(res2.clearedCookies[0].name, "admin_token");
  });

  // ── Addresses Controller ────────────────────────────────
  it("createAddress rejects missing nickname/street and saves valid address", async () => {
    const badRes = createMockRes();
    await createAddress({ user: { _id: "u1" }, body: { nickname: "", street: "" } }, badRes, noopNext);
    assert.equal(badRes.statusCode, 400);

    mock.method(Address, "create", async (data) => ({ _id: "addr1", ...data }));
    const okRes = createMockRes();
    await createAddress(
      { user: { _id: "u1" }, body: { nickname: "Home", street: "10 Nile St", lat: 30.04, lng: 31.23 } },
      okRes,
      noopNext
    );
    assert.equal(okRes.statusCode, 201);
    assert.equal(okRes.body.address.lat, 30.04);
  });

  it("deleteAddress returns 404 when address is missing", async () => {
    mock.method(Address, "findOneAndDelete", async () => null);
    const res = createMockRes();
    await deleteAddress({ params: { id: "missing" }, user: { _id: "u1" } }, res, noopNext);
    assert.equal(res.statusCode, 404);
  });

  // ── Pickups Controller ──────────────────────────────────
  it("createPickup rejects past dates and clamps weight to max 1000kg", async () => {
    mock.method(Address, "findOne", async () => ({ _id: "a1", street: "Nile", city: "Cairo" }));

    const pastRes = createMockRes();
    await createPickup(
      {
        user: { _id: "u1", name: "Sara" },
        body: {
          address: "a1",
          wasteTypes: ["Plastic"],
          pickupDate: "2020-01-01",
          pickupTime: "Morning",
        },
      },
      pastRes,
      noopNext
    );
    assert.equal(pastRes.statusCode, 400);

    mock.method(Pickup, "create", async (doc) => ({ ...doc, requestCode: "PK-999" }));
    mock.method(Notification, "create", async (n) => n);

    const futureDate = new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10);
    const okRes = createMockRes();
    await createPickup(
      {
        user: { _id: "u1", name: "Sara" },
        body: {
          address: "a1",
          wasteTypes: ["Plastic", "Metal"],
          pickupDate: futureDate,
          pickupTime: "Morning",
          estimatedWeightKg: 5000,
        },
      },
      okRes,
      noopNext
    );
    assert.equal(okRes.statusCode, 201);
    assert.equal(okRes.body.pickup.estimatedWeightKg, 1000);
  });

  it("cancelPickup blocks already-completed pickups with 400", async () => {
    mock.method(Pickup, "findOne", async () => ({ status: "Completed" }));
    const res = createMockRes();
    await cancelPickup({ params: { id: "p1" }, user: { _id: "u1" } }, res, noopNext);
    assert.equal(res.statusCode, 400);
  });

  // ── Bin Requests Controller ─────────────────────────────
  it("createBinRequest calculates totalPrice from active Pricing snapshot & quantities", async () => {
    mock.method(Pricing, "findOne", () => ({
      lean: async () => ({
        binPrices: { Small: 10, Medium: 18, Large: 25, Smart: 45 },
        pickupRatePerKg: 2,
        updatedAt: new Date(),
      }),
    }));
    mock.method(Address, "findOne", async () => ({ _id: "a1", street: "10 Tahrir", city: "Cairo" }));
    mock.method(BinRequest, "create", async (doc) => ({ ...doc, requestCode: "BN-101" }));
    mock.method(Notification, "create", async (n) => n);

    const req = {
      user: { _id: "u1", name: "Nour" },
      body: {
        address: "a1",
        items: [
          { binType: "Large", quantity: 2 },
          { binType: "Small", quantity: 1 },
        ],
        deliveryDate: "2026-12-20",
        deliveryTime: "Afternoon",
      },
    };
    const res = createMockRes();
    await createBinRequest(req, res, noopNext);

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.request.totalPrice, 60); // 2*25 + 1*10
    assert.equal(res.body.request.items[0].unitPrice, 25);
  });

  it("cancelBinRequest blocks non-Pending bin requests with 400", async () => {
    mock.method(BinRequest, "findOne", async () => ({ status: "Approved" }));
    const res = createMockRes();
    await cancelBinRequest({ params: { id: "b1" }, user: { _id: "u1" } }, res, noopNext);
    assert.equal(res.statusCode, 400);
  });

  // ── Rewards Controller ──────────────────────────────────
  it("redeemReward validates balance atomically and generates ECO voucher", async () => {
    mock.method(User, "findOneAndUpdate", async () => null);
    const lowRes = createMockRes();
    await redeemReward({ user: { _id: "u1" }, body: { rewardId: "voucher-1" } }, lowRes, noopNext);
    assert.equal(lowRes.statusCode, 400);

    mock.restoreAll();
    mock.method(User, "findOneAndUpdate", async () => ({ _id: "u1", points: 250 }));
    mock.method(RewardTransaction, "create", async (tx) => tx);
    mock.method(Notification, "create", async (n) => n);

    const okRes = createMockRes();
    await redeemReward({ user: { _id: "u1" }, body: { rewardId: "voucher-1" } }, okRes, noopNext);
    assert.equal(okRes.statusCode, 201);
    assert.equal(okRes.body.points, 250);
    assert.match(okRes.body.voucherCode, /^ECO-[A-F0-9]{6}$/);
  });

  // ── Admin Controllers ───────────────────────────────────
  it("updatePickupRate enforces bounds and saves clean decimal rate", async () => {
    const badRes = createMockRes();
    await updatePickupRate({ body: { pickupRatePerKg: -5 } }, badRes, noopNext);
    assert.equal(badRes.statusCode, 400);

    mock.method(Pricing, "findOneAndUpdate", () => ({
      lean: async () => ({ pickupRatePerKg: 2.5, updatedAt: new Date("2026-12-01") }),
    }));
    const okRes = createMockRes();
    await updatePickupRate({ body: { pickupRatePerKg: 2.5 } }, okRes, noopNext);
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.body.pickupRatePerKg, 2.5);
  });

  it("updatePickupStatus calculates revenue & CO2 when status becomes Completed", async () => {
    const doc = {
      _id: "p1",
      user: "u1",
      requestCode: "PK-10",
      estimatedWeightKg: 10,
      status: "In Progress",
      save: async () => {},
    };
    mock.method(Pickup, "findById", async () => doc);
    mock.method(Pricing, "findOne", () => ({
      lean: async () => ({ binPrices: {}, pickupRatePerKg: 2.0 }),
    }));
    mock.method(User, "findByIdAndUpdate", async () => ({}));
    mock.method(Notification, "create", async () => ({}));

    const res = createMockRes();
    await updatePickupStatus(
      { params: { id: "p1" }, body: { status: "Completed", actualWeightKg: 15 } },
      res,
      noopNext
    );
    assert.equal(res.statusCode, 200);
    assert.equal(doc.actualWeightKg, 15);
    assert.equal(doc.revenueAmount, 30);
    assert.equal(doc.co2SavedKg, 30);
  });

  it("awardPickupPoints validates 10-5000 bounds and rejects uncompleted pickups", async () => {
    const badRes = createMockRes();
    await awardPickupPoints({ params: { id: "p1" }, body: { points: 5 } }, badRes, noopNext);
    assert.equal(badRes.statusCode, 422);

    mock.method(Pickup, "findById", async () => ({ status: "Pending" }));
    const conflictRes = createMockRes();
    await awardPickupPoints({ params: { id: "p1" }, body: { points: 100 } }, conflictRes, noopNext);
    assert.equal(conflictRes.statusCode, 409);
  });

  it("updateBinPrices freezes legacy requests without changing priced requests & updates prices", async () => {
    let legacySaved = false;
    const legacyDoc = {
      binTypes: ["Small"],
      items: [],
      totalPrice: 0,
      save: async () => {
        legacySaved = true;
      },
    };
    mock.method(Pricing, "findOne", () => ({
      lean: async () => ({ binPrices: { Small: 10, Medium: 18, Large: 25, Smart: 45 } }),
    }));
    mock.method(BinRequest, "find", async () => [legacyDoc]);
    mock.method(Pricing, "findOneAndUpdate", () => ({
      lean: async () => ({
        binPrices: { Small: 12, Medium: 20, Large: 30, Smart: 50 },
        updatedAt: new Date("2026-12-03"),
      }),
    }));

    const res = createMockRes();
    await updateBinPrices({ body: { Small: 12, Medium: 20, Large: 30, Smart: 50 } }, res, noopNext);

    assert.equal(res.statusCode, 200);
    assert.equal(legacySaved, true);
    assert.equal(legacyDoc.totalPrice, 10); // Frozen at previous price!
    assert.equal(res.body.data.Small, 12);
  });

  it("updateUserStatus rejects invalid statuses with 400", async () => {
    const res = createMockRes();
    await updateUserStatus({ params: { id: "u1" }, body: { status: "deleted" } }, res, noopNext);
    assert.equal(res.statusCode, 400);
  });

  it("updateMe invalidates existing sessions on password change and requires OTP verification before changing email", async () => {
    const currentHash = await bcrypt.hash("OldPass123", 4);
    const userDoc = {
      _id: "u55",
      name: "Mona",
      email: "mona@old.com",
      phone: "0100000",
      role: "user",
      status: "active",
      isVerified: true,
      passwordHash: currentHash,
      tokenVersion: 0,
      pendingEmail: null,
      pendingEmailCode: null,
      pendingEmailExpires: null,
      save: async () => {},
    };

    mock.method(User, "findById", () => ({ select: async () => userDoc }));
    mock.method(User, "findOne", async () => null);

    // 1) Email change must NOT mutate user.email directly; must set pendingEmail + OTP
    const emailRes = createMockRes();
    await updateMe(
      {
        user: { _id: "u55" },
        body: { email: "mona@new.com", currentPassword: "OldPass123" },
      },
      emailRes,
      noopNext
    );
    assert.equal(emailRes.statusCode, 200);
    assert.equal(userDoc.email, "mona@old.com");
    assert.equal(userDoc.pendingEmail, "mona@new.com");
    assert.equal(emailRes.body.emailVerificationRequired, true);
    assert.match(emailRes.body.verifyCode, /^\d{6}$/);

    // 2) verifyEmailChange activates pendingEmail & rotates tokenVersion
    mock.method(User, "findOne", (q) =>
      q?.pendingEmailCode ? { select: async () => userDoc } : Promise.resolve(null)
    );
    const verifyRes = createMockRes();
    await verifyEmailChange(
      { user: { _id: "u55" }, body: { code: emailRes.body.verifyCode } },
      verifyRes,
      noopNext
    );
    assert.equal(verifyRes.statusCode, 200);
    assert.equal(userDoc.email, "mona@new.com");
    assert.equal(userDoc.pendingEmail, null);
    assert.equal(userDoc.tokenVersion, 1);

    // 3) Password change increments tokenVersion, sets passwordChangedAt, clears cookies, requiresReauth
    const pwRes = createMockRes();
    await updateMe(
      {
        user: { _id: "u55" },
        body: { currentPassword: "OldPass123", newPassword: "NewStrong99" },
      },
      pwRes,
      noopNext
    );
    assert.equal(pwRes.statusCode, 200);
    assert.equal(pwRes.body.requiresReauth, true);
    assert.equal(userDoc.tokenVersion, 2);
    assert.ok(userDoc.passwordChangedAt instanceof Date);
    assert.ok(pwRes.clearedCookies.some((c) => c.name === "user_token"));
  });
});

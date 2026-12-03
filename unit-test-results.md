# Gaya Loop — Unit Test Results

- **Date:** 2026-12-03
- **Runner:** Node.js v26.3.1 built-in test runner (`node --import ./tests/setupEnv.js --test tests/*.test.js`)
- **Command:** `npm test` inside `server/`
- **Scope:** Unit tests covering Express helpers/async error handling, JWT auth & admin middleware, and Auth/Customer/Admin controllers with Mongoose model & response mocks (`node:test` `mock.method`).
- **Summary:** `tests 26` | `suites 3` | **`pass 26`** | `fail 0` | `skipped 0` | `duration_ms 1524.1652`

---

## Test Files

1. `server/tests/helpers.test.js` — `escapeRegex`, `csvCell`, `buildListFilter`, `asyncHandler`
2. `server/tests/auth.middleware.test.js` — `requireAuth` & `requireAdminAuth`
3. `server/tests/controllers.test.js` — `authController`, `addressesController`, `pickupsController`, `binRequestsController`, `rewardsController`, `admin/pickupsController`, `admin/operationsController`

---

## Verbatim Test Runner Output

```text
> gaya-loop-server@1.0.0 test
> node --import ./tests/setupEnv.js --test tests/*.test.js

▶ Middleware: requireAuth & requireAdminAuth
  ✔ requireAuth returns 401 when no token is provided (1.4094ms)
  ✔ requireAuth attaches req.user and invokes next() for an active Bearer token (4.4538ms)
  ✔ requireAuth blocks suspended users with 403 (1.3781ms)
  ✔ requireAdminAuth rejects non-admin customer tokens with 403 (1.3155ms)
  ✔ requireAdminAuth sets req.admin and invokes next() for active admins (1.2486ms)
✔ Middleware: requireAuth & requireAdminAuth (11.7936ms)
▶ Controllers: Auth, Customer & Admin
  ✔ register rejects weak passwords with 400 (2.2155ms)
  ✔ register creates unverified user and returns 6-digit verifyCode when mailer is off (273.7983ms)
  ✔ login blocks admin accounts from customer endpoint with 401 (2.7408ms)
  ✔ login issues JWT and sets user_token cookie for valid verified customer (6.7291ms)
  ✔ logout & adminLogout clear respective cookies (0.5868ms)
  ✔ createAddress rejects missing nickname/street and saves valid address (0.7252ms)
  ✔ deleteAddress returns 404 when address is missing (0.4089ms)
  ✔ createPickup rejects past dates and clamps weight to max 1000kg (1.0364ms)
  ✔ cancelPickup blocks already-completed pickups with 400 (0.4563ms)
  ✔ createBinRequest calculates totalPrice from active Pricing snapshot & quantities (0.9975ms)
  ✔ cancelBinRequest blocks non-Pending bin requests with 400 (0.3287ms)
  ✔ redeemReward validates balance atomically and generates ECO voucher (0.778ms)
  ✔ updatePickupRate enforces bounds and saves clean decimal rate (0.383ms)
  ✔ updatePickupStatus calculates revenue & CO2 when status becomes Completed (0.6063ms)
  ✔ awardPickupPoints validates 10-5000 bounds and rejects uncompleted pickups (0.3005ms)
  ✔ updateBinPrices freezes legacy requests without changing priced requests & updates prices (0.5957ms)
  ✔ updateUserStatus rejects invalid statuses with 400 (0.1803ms)
✔ Controllers: Auth, Customer & Admin (295.6097ms)
▶ Utils: helpers & asyncHandler
  ✔ escapeRegex escapes special regular expression metacharacters (2.3457ms)
  ✔ csvCell neutralizes formula-injection prefixes and escapes double quotes (0.3402ms)
  ✔ buildListFilter ignores 'all' status and builds regex $or across searchFields (0.4703ms)
  ✔ asyncHandler forwards rejected async errors to Express next(err) (0.3068ms)
✔ Utils: helpers & asyncHandler (5.0526ms)
ℹ tests 26
ℹ suites 3
ℹ pass 26
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1524.1652
```

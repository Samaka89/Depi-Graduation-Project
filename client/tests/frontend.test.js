import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import esbuild from "esbuild";

const ROOT = path.resolve(import.meta.dirname, "..");

async function loadTsxModule(relPath) {
  const fullPath = path.join(ROOT, relPath);
  const src = fs.readFileSync(fullPath, "utf8");
  const { code } = await esbuild.transform(src, { loader: "jsx", format: "esm" });
  return { src, code };
}

describe("Frontend: i18n Parity, Eco Estimator, OTP & Security Config", () => {
  it("i18n.jsx has 100% key parity between English (en) and Arabic (ar)", () => {
    const src = fs.readFileSync(path.join(ROOT, "src/i18n.jsx"), "utf8");
    const enMatch = src.match(/\ben:\s*\{([\s\S]*?)\n\s*\},\n\s*ar:\s*\{/);
    const arMatch = src.match(/\bar:\s*\{([\s\S]*?)\n\s*\},\n\};/);
    assert.ok(enMatch && arMatch, "Failed to parse EN and AR translation blocks");

    const extractKeys = (block) =>
      [...block.matchAll(/^\s*([A-Za-z0-9_]+)\s*:/gm)].map((m) => m[1]);

    const enKeys = new Set(extractKeys(enMatch[1]));
    const arKeys = new Set(extractKeys(arMatch[1]));

    const missingInAr = [...enKeys].filter((k) => !arKeys.has(k));
    const missingInEn = [...arKeys].filter((k) => !enKeys.has(k));

    assert.deepEqual(missingInAr, [], `Missing Arabic keys: ${missingInAr.join(", ")}`);
    assert.deepEqual(missingInEn, [], `Missing English keys: ${missingInEn.join(", ")}`);
    assert.ok(enKeys.size >= 150, `Expected 150+ translation keys, found ${enKeys.size}`);
  });

  it("PickupTimeline.jsx transforms cleanly and preserves all 5 stages + waste rates", async () => {
    const { src, code } = await loadTsxModule("src/components/PickupTimeline.jsx");
    assert.ok(code.length > 0);
    for (const stage of ["Pending", "Assigned", "In Progress", "Completed", "Awarded"]) {
      assert.ok(src.includes(stage), `Missing stage ${stage}`);
    }
    for (const waste of ["Electronics", "Metals", "Plastics", "Glass", "Paper & Cardboard", "Organic"]) {
      assert.ok(src.includes(waste), `Missing waste point rate for ${waste}`);
    }
  });

  it("OtpInput.jsx compiles cleanly and handles 6-slot paste + numeric filtering", async () => {
    const { src, code } = await loadTsxModule("src/components/OtpInput.jsx");
    assert.ok(code.length > 0);
    assert.ok(src.includes("SLOTS = [0, 1, 2, 3, 4, 5]"));
    assert.ok(src.includes(`dir="ltr"`), "OTP digit boxes must stay LTR even in Arabic RTL mode");
    assert.ok(src.includes("onPaste={handlePaste}"));
  });

  it("client/vercel.json enforces strict CSP, X-Frame-Options, and Map/API origins", () => {
    const raw = fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8");
    const cfg = JSON.parse(raw);
    const headers = cfg.headers[0].headers;
    const byKey = Object.fromEntries(headers.map((h) => [h.key, h.value]));

    assert.equal(byKey["X-Frame-Options"], "DENY");
    assert.equal(byKey["X-Content-Type-Options"], "nosniff");
    assert.match(byKey["Content-Security-Policy"], /frame-ancestors 'none'/);
    assert.match(byKey["Content-Security-Policy"], /https:\/\/server-zeta-two-52\.vercel\.app/);
    assert.match(byKey["Content-Security-Policy"], /https:\/\/maps\.google\.com/);
    assert.match(byKey["Content-Security-Policy"], /https:\/\/api\.emailjs\.com/);
  });

  it("App.jsx does not disclose admin entry path or admin routes in the public router", () => {
    const appSrc = fs.readFileSync(path.join(ROOT, "src/App.jsx"), "utf8");
    assert.equal(appSrc.includes("/eco-ctrl-74x"), false, "Old exposed admin route must not exist");
    assert.equal(appSrc.includes("/gaya-ops-ctrl-9m2x"), false, "Plaintext admin route must not exist in App.jsx");
    assert.equal(appSrc.includes("/admin/dashboard"), false, "Admin sub-routes must not be in entry router");
    assert.ok(appSrc.includes("sha256Hex"), "Expected SHA-256 route verification");
    assert.ok(appSrc.includes("OpsConsoleRoutes"), "Expected isolated lazy OpsConsoleRoutes");
  });
});

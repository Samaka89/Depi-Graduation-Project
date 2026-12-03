import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { escapeRegex, csvCell, buildListFilter } from "../src/utils/helpers.js";
import { asyncHandler } from "../src/utils/asyncHandler.js";

describe("Utils: helpers & asyncHandler", () => {
  it("escapeRegex escapes special regular expression metacharacters", () => {
    const escaped = escapeRegex("cairo.street+1?(a)[b]*^$\\");
    assert.equal(escaped, "cairo\\.street\\+1\\?\\(a\\)\\[b\\]\\*\\^\\$\\\\");
  });

  it("csvCell neutralizes formula-injection prefixes and escapes double quotes", () => {
    assert.equal(csvCell("=CMD('calc')"), `"'=CMD('calc')"`);
    assert.equal(csvCell("+123"), `"'+123"`);
    assert.equal(csvCell("-SUM(A1)"), `"'-SUM(A1)"`);
    assert.equal(csvCell("@evil"), `"'@evil"`);
    assert.equal(csvCell('Eco "Loop"'), `"Eco ""Loop"""`);
    assert.equal(csvCell(null), `""`);
  });

  it("buildListFilter ignores 'all' status and builds regex $or across searchFields", () => {
    const filterAll = buildListFilter({ status: "all", search: "cairo" }, ["city", "street"]);
    assert.equal(filterAll.status, undefined);
    assert.equal(filterAll.$or.length, 2);
    assert.ok(filterAll.$or[0].city instanceof RegExp);
    assert.equal(filterAll.$or[0].city.test("Cairo"), true);

    const filterPending = buildListFilter({ status: "Pending", search: "" }, ["city"]);
    assert.ok(filterPending.status instanceof RegExp);
    assert.equal(filterPending.status.test("pending"), true);
    assert.equal(filterPending.$or, undefined);
  });

  it("asyncHandler forwards rejected async errors to Express next(err)", async () => {
    const boom = new Error("DB failure");
    let captured = null;
    const wrapped = asyncHandler(async () => {
      throw boom;
    });
    await wrapped({}, {}, (err) => {
      captured = err;
    });
    assert.equal(captured, boom);
  });
});

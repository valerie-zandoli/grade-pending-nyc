// Checks completeness.js's pullLooksComplete(), the guard recompute.js runs
// before it fits anything against a live pull.  No network and no fixture:
// the function only compares three counts.
//
// Run with:  node tests/test_live_completeness.js
const assert = require("assert");
const { pullLooksComplete } = require("../completeness.js");

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
}

check("a pull that received every row of a steady feed is complete", () => {
  const verdict = pullLooksComplete(294998, 294998, 294998);
  assert.strictEqual(verdict.complete, true);
});

check("a pull that stopped early is not complete, and says why", () => {
  // The failure this project was built to catch:  a paginated pull that
  // ends before the last page and hands the model a partial dataset.
  const verdict = pullLooksComplete(250000, 294998, 294998);
  assert.strictEqual(verdict.complete, false);
  assert.ok(typeof verdict.reason === "string" && verdict.reason.length > 0);
});

check("a missing or broken count is never treated as complete", () => {
  assert.strictEqual(pullLooksComplete(NaN, 294998, 294998).complete, false);
  assert.strictEqual(pullLooksComplete(294998, undefined, 294998).complete, false);
  assert.strictEqual(pullLooksComplete(294998, 294998, -1).complete, false);
});

console.log(`${passed} checks passed`);

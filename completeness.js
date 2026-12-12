// Decides whether a paginated pull from the live feed came back whole.
//
// The city's restaurant-inspection feed is a rolling window:  it adds new
// inspections and removes old ones (closed restaurants, dismissed
// violations, records past the city's retention period).  Its total row
// count therefore rises and falls, so no fixed number from an earlier
// snapshot can say whether a pull is complete.  On 11 December 2026 the
// feed held 294,998 rows, close to the 295,048 of the 13 August 2026
// snapshot, yet only 261,236 of that snapshot's rows were still in it.
//
// What can say it:  the rows a pull actually received, compared with the
// count the feed itself reports at the same time, asked once just before
// the pull starts and once just after it ends.  recompute.js gathers those
// three numbers and calls pullLooksComplete() before it fits anything.
//
// Pure function with no network access, so tests/test_live_completeness.js
// can check it in Node and recompute.js can call it in the browser.

function pullLooksComplete(receivedRows, countBefore, countAfter) {
  const counts = [receivedRows, countBefore, countAfter];
  if (!counts.every((n) => Number.isInteger(n) && n >= 0)) {
    return {
      complete: false,
      reason: "A row count was missing or was not a whole number, so completeness cannot be confirmed.",
    };
  }

  if (countBefore !== countAfter) return { complete: false, reason: "The feed changed during the pull, so rows may have been skipped or repeated.  Please try again." };
  if (receivedRows !== countBefore) return { complete: false, reason: "The pull received " + receivedRows + " rows, but the feed reported " + countBefore + "." };
  return { complete: true };
}

if (typeof module !== "undefined") {
  module.exports = { pullLooksComplete };
}

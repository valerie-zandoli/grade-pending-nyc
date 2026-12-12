// Step 1 of the live check:  asks the city's feed how many rows it holds
// right now, then unlocks step 2 (recompute.js).
//
// This page once compared that count with 295,048, the size of the
// 13 August 2026 snapshot behind the published numbers, and refused to go
// on below it, on the belief that the feed only grows.  It does not:  the
// feed is a rolling window that also drops old records.  By 11 December
// 2026 it held 294,998 rows, and only 261,236 of the snapshot's rows were
// still in it.  A fixed number therefore cannot tell a broken pull from an
// ordinary day, and a count above it would not prove a pull whole either.
// The completeness guard now lives in step 2, which compares the rows a
// pull actually receives with the feed's own count, asked before and after
// the pull (see completeness.js).
(() => {
  const API_ENDPOINT = "https://data.cityofnewyork.us/resource/43nn-pn8j.json";

  // Size of the 13 August 2026 snapshot behind the published numbers
  // (see NOTES.md / README.md).  Shown for context only; it is not a
  // threshold.
  const SNAPSHOT_COUNT = 295048;

  // Socrata occasionally takes a while to answer a count query under
  // load; past this, treat the request as failed rather than waiting
  // indefinitely with no signal.
  const REQUEST_TIMEOUT_MS = 15000;

  const statusEl = document.getElementById("live-check-status");

  function renderLoading() {
    statusEl.innerHTML = `<p>Asking the live feed how many rows it holds right now&hellip;</p>`;
  }

  function renderCounted(liveCount) {
    statusEl.innerHTML = `
      <p><strong>The live feed reports ${liveCount.toLocaleString()} rows right now.</strong></p>
      <p class="note">The published numbers come from a fixed snapshot of ${SNAPSHOT_COUNT.toLocaleString()} rows, pulled on 13 August 2026 and kept with this project.  The city's feed is a rolling window:  it adds new inspections and drops old ones, so today's count can sit above or below the snapshot without anything being wrong, and a count alone cannot say whether a pull is whole.  The recompute step below checks that instead:  it compares the rows your browser receives with the feed's own count, asked just before and just after the pull, and stops with no result if they do not agree.</p>
    `;
    document.dispatchEvent(new CustomEvent("livecheck:counted", { detail: { liveCount } }));
  }

  function renderFailed(reason) {
    statusEl.innerHTML = `
      <p><strong>Unable to reach the live feed right now.</strong></p>
      <p class="note">${reason} No live result to show.  The published result stays in <a href="outputs/reinspection_model_results.txt">outputs/reinspection_model_results.txt</a>. <button type="button" id="live-check-retry">Try again</button></p>
    `;
    document.getElementById("live-check-retry").addEventListener("click", runCheck);
  }

  function runCheck() {
    renderLoading();

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    const params = new URLSearchParams({ "$select": "count(*) as row_count" });

    fetch(`${API_ENDPOINT}?${params}`, { signal: controller.signal })
      .then((response) => {
        clearTimeout(timeoutId);
        if (!response.ok) {
          throw new Error(`the feed responded with status ${response.status}.`);
        }
        return response.json();
      })
      .then((rows) => {
        // A malformed or empty response here is the same ambiguous shape
        // covered in this project's own design notes:  a request that
        // "succeeded" but did not answer the question.  Treated as failed,
        // not as a count of zero, since zero rows is not a possible state
        // for this feed.
        const liveCount = rows && rows[0] && Number(rows[0].row_count);
        if (!liveCount || Number.isNaN(liveCount)) {
          renderFailed("The feed returned a response with no usable row count.");
          return;
        }
        renderCounted(liveCount);
      })
      .catch((error) => {
        clearTimeout(timeoutId);
        const reason = error.name === "AbortError"
          ? "The request took too long and was stopped."
          : "The request failed before it reached the feed.";
        renderFailed(reason);
      });
  }

  runCheck();
})();

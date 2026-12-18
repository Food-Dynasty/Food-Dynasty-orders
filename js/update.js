/**
 * Keeps the app up to date. A home-screen app has no refresh button, and phones
 * keep the old page running in the background for days. This compares the version
 * that is running with the one on the server when the app opens, when it comes back
 * to the front, and every few minutes. It reloads by itself when nothing is being
 * typed; otherwise it shows an "Update" bar so no work is lost.
 */
"use strict";

(function () {
  const CHECK_EVERY = 5 * 60 * 1000;
  const MIN_GAP = 20 * 1000;            // don't check twice in a row
  const VERSION = /js\/app\.js\?v=([0-9a-z]+)/;

  const ownScript = document.querySelector('script[src*="js/app.js"]');
  const running = ownScript && (ownScript.getAttribute("src").match(VERSION) || [])[1];
  if (!running) return;

  const label = document.getElementById("app-version");
  if (label) label.textContent = "Version " + running;

  // True while a reload would throw away someone's work
  function busy() {
    if (/^#\/(new|website|login)/.test(location.hash)) return true;
    if (typeof draft !== "undefined" && (draft.customer || draft.kind)) return true;
    return Boolean(document.querySelector("#view form"));
  }

  // Remember which version we already reloaded for, so a slow server can't cause a loop
  function alreadyTried(version) {
    try { return sessionStorage.getItem("fd-updated-to") === version; } catch (error) { return true; }
  }

  function reload(version) {
    try { sessionStorage.setItem("fd-updated-to", version); } catch (error) { /* private mode */ }
    location.reload();
  }

  function showBar(version) {
    if (document.getElementById("update-bar")) return;
    const bar = document.createElement("div");
    bar.id = "update-bar";
    bar.className = "update-bar no-print";
    bar.setAttribute("role", "status");
    bar.innerHTML = '<span>A new version is ready. Finish what you\'re doing first.</span><button type="button" class="btn">Update</button>';
    bar.querySelector("button").addEventListener("click", function () { reload(version); });
    document.querySelector(".app-header").insertAdjacentElement("afterend", bar);
  }

  let lastCheck = 0;
  async function check() {
    if (document.visibilityState === "hidden" || Date.now() - lastCheck < MIN_GAP) return;
    lastCheck = Date.now();
    try {
      const response = await fetch(location.pathname + "?check=" + Date.now(), { cache: "no-store" });
      if (!response.ok) return;
      const latest = ((await response.text()).match(VERSION) || [])[1];
      if (!latest || latest === running) return;
      if (busy() || alreadyTried(latest)) showBar(latest);
      else reload(latest);
    } catch (error) {
      // Offline: try again next time
    }
  }

  check();
  setInterval(check, CHECK_EVERY);
  document.addEventListener("visibilitychange", check);
  window.addEventListener("pageshow", check);
})();

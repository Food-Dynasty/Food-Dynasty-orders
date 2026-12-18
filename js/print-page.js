/**
 * print.html: draws one printed copy (customer or kitchen) from the order in the
 * link, then opens the print window. The order is read once and the link is
 * cleared, so the customer's details don't stay in the address bar.
 */
"use strict";

// The same small helpers the app uses (js/app.js)
const moneyFormat = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
function money(amount) { return moneyFormat.format(Number(amount) || 0); }
function esc(text) {
  return String(text == null ? "" : text).replace(/[&<>"']/g, function (ch) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
  });
}
function digitsOnly(text) { return String(text || "").replace(/\D/g, ""); }
function prettyPhone(phone) {
  const d = digitsOnly(phone);
  if (d.length === 10) return "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6);
  if (d.length === 11 && d[0] === "1") return prettyPhone(d.slice(1));
  return phone || "";
}
function row(label, value, extraClass) {
  return '<p class="total-row ' + esc(extraClass || "") + '"><span>' + esc(label) + "</span><span>" + esc(value) + "</span></p>";
}

(function () {
  const sheet = document.getElementById("print-sheet");
  let data = null;
  try {
    data = JSON.parse(decodeURIComponent(location.hash.slice(1)));
  } catch (error) {
    data = null;
  }
  history.replaceState(null, "", location.pathname);   // clear the order from the link

  if (!data || !data.order) {
    sheet.innerHTML = '<p class="empty">Nothing to print. Go back to the order and tap the print button again.</p>';
    return;
  }

  const balance = Number(data.balance) || 0;
  sheet.innerHTML = data.copy === "customer" ? customerCopyHTML(data.order, balance) : kitchenCopyHTML(data.order, balance);

  document.getElementById("print-now").addEventListener("click", function () { window.print(); });
  document.getElementById("print-close").addEventListener("click", function () {
    window.close();
    history.back();   // if the browser won't close the tab, go back instead
  });

  // Open the print window once the logo has loaded, so it's on the page
  const logo = sheet.querySelector("img");
  function go() { setTimeout(function () { window.print(); }, 300); }
  if (logo && !logo.complete) logo.addEventListener("load", go, { once: true });
  else go();
})();

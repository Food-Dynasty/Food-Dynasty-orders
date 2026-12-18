/**
 * Printed copies of an order: the customer's confirmation and the kitchen copy.
 * Used by the staff app (js/app.js) and by the website's print-order.html, which the
 * iPhone home-screen app opens because iOS won't print from inside it.
 * Needs these helpers from the page: esc, money, prettyPhone, row.
 * Every value is escaped, because print-order.html gets the order from its link.
 */
"use strict";

function customerCopyHTML(o, balance) {
  const c = o.customer || {};
  const isDelivery = o.fulfillment === "delivery";
  const ordered = new Date(o.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const due = new Date(o.due_at).toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });

  return (
    '<section class="customer-copy" aria-hidden="true">' +
      '<header class="cc-head">' +
        '<img src="images/logo.png" alt="Food Dynasty" class="cc-logo">' +
        '<div class="cc-store">' +
          "<strong>Food Dynasty Supermarket</strong><br>" +
          "1071 Bay St, Staten Island, NY 10305<br>" +
          "(718) 816-1100 · fooddynastymarket.com" +
        "</div>" +
      "</header>" +

      '<h1 class="cc-title">Catering Order Confirmation</h1>' +
      '<p class="cc-meta">Order #' + esc(o.id) + " · Placed " + esc(ordered) + "</p>" +

      '<div class="cc-two">' +
        "<div><h3>Customer</h3><p>" + esc(c.name) + "<br>" + esc(prettyPhone(c.phone)) + "</p></div>" +
        "<div><h3>" + (isDelivery ? "Delivery" : "Pickup") + "</h3><p>" + esc(due) +
          (isDelivery ? "<br>" + esc(o.delivery_address) : "<br>At the store, 1071 Bay St") + "</p></div>" +
      "</div>" +

      '<table class="cc-items">' +
        "<thead><tr><th>Item</th><th>Amount</th></tr></thead><tbody>" +
        (o.items || []).map(function (line) {
          return "<tr><td>" + esc(line.label || line.name) +
            (line.choices_text ? "<br><small>" + esc(line.choices_text) + "</small>" : "") +
            (line.note ? "<br><small>" + esc(line.note) + "</small>" : "") +
                 "</td><td>" + money(line.line_total) + "</td></tr>";
        }).join("") +
        "</tbody></table>" +

      '<div class="cc-totals">' +
        row("Subtotal", money(o.subtotal)) +
        (Number(o.delivery_fee) ? row("Delivery fee", money(o.delivery_fee)) : "") +
        row(o.tax_exempt ? "Sales tax (tax exempt)" : "NYC sales tax", money(o.tax)) +
        row("Total", money(o.total), "grand") +
        row("Deposit paid", money(o.deposit_paid)) +
        row("Balance due " + (isDelivery ? "on delivery" : "at pickup"), money(balance), "grand") +
      "</div>" +

      (o.notes ? '<p class="cc-notes"><strong>Notes:</strong> ' + esc(o.notes) + "</p>" : "") +

      '<div class="cc-policy">' +
        "<strong>Good to know</strong>" +
        "<ul>" +
          "<li>Changes or cancellations must be made at least 3 days before " + (isDelivery ? "delivery" : "pickup") + ".</li>" +
          "<li>Cancelled credit card orders have a 10% cancellation fee.</li>" +
          "<li>Hot trays come fully cooked: heat at 350°F for about 30 minutes (2 hours in chafing racks).</li>" +
          "<li>Rack and board deposits are refunded when returned within 1 week.</li>" +
        "</ul>" +
      "</div>" +
      '<p class="cc-thanks">Thank you for choosing Food Dynasty!</p>' +
    "</section>"
  );
}

// The kitchen / driver copy: what to make, for whom, when (used by print.html)
function kitchenCopyHTML(o, balance) {
  const c = o.customer || {};
  const isDelivery = o.fulfillment === "delivery";
  const isCatering = o.kind === "catering";
  const due = new Date(o.due_at).toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
  const lines = isCatering
    ? (o.items || []).map(function (line) {
        return "<tr><td>" + esc(line.label || line.name) +
          (line.choices_text ? "<br><strong>" + esc(line.choices_text) + "</strong>" : "") +
          (line.note ? "<br><small>Note: " + esc(line.note) + "</small>" : "") +
          "</td><td>" + money(line.line_total) + "</td></tr>";
      }).join("")
    : String(o.items_text || "").split("\n").filter(function (t) { return t.trim(); }).map(function (t) {
        return '<tr><td colspan="2">' + esc(t) + "</td></tr>";
      }).join("");

  return (
    '<section class="customer-copy kitchen-copy">' +
      '<h1 class="cc-title">Order #' + esc(o.id) + " · " + (isCatering ? "Catering" : "Grocery") + "</h1>" +
      '<p class="cc-meta"><strong>' + (isDelivery ? "Deliver" : "Pickup") + ": " + esc(due) + "</strong></p>" +
      '<div class="cc-two">' +
        "<div><h3>Customer</h3><p>" + esc(c.name) + "<br>" + esc(prettyPhone(c.phone)) + "</p></div>" +
        "<div><h3>" + (isDelivery ? "Deliver to" : "Pickup") + "</h3><p>" +
          (isDelivery ? esc(o.delivery_address) : "At the store, 1071 Bay St") + "</p></div>" +
      "</div>" +
      '<table class="cc-items"><thead><tr><th>Items</th><th>' + (isCatering ? "Amount" : "") + "</th></tr></thead><tbody>" +
        lines + "</tbody></table>" +
      (isCatering
        ? '<div class="cc-totals">' +
            row("Subtotal", money(o.subtotal)) +
            (Number(o.delivery_fee) ? row("Delivery fee", money(o.delivery_fee)) : "") +
            row(o.tax_exempt ? "Tax (exempt)" : "Tax", money(o.tax)) +
            row("Total", money(o.total), "grand") +
            (Number(o.deposit_paid) ? row("Deposit paid", money(o.deposit_paid)) + row("Balance due", money(balance), "grand") : "") +
          "</div>"
        : (Number(o.total) ? '<div class="cc-totals">' + row("Register total", money(o.total), "grand") + "</div>" : "")) +
      (o.payment_method ? '<p class="cc-notes"><strong>Payment:</strong> ' + esc(o.payment_method) + "</p>" : "") +
      (o.notes ? '<p class="cc-notes"><strong>Notes:</strong> ' + esc(o.notes) + "</p>" : "") +
    "</section>"
  );
}

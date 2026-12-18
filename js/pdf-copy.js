/**
 * Printing from the iPhone home-screen app. iOS won't print web pages there, but its
 * Share menu prints PDF files, so this draws an order's customer or kitchen copy as a
 * PDF and hands it to the Share menu. Everything is made on the phone; nothing is
 * uploaded. Computers and Android keep using the normal print window (js/copies.js).
 * Uses money and prettyPhone from js/app.js.
 */
"use strict";

const PdfCopy = (function () {
  const LIBRARY = "https://cdn.jsdelivr.net/npm/jspdf@3.0.1/dist/jspdf.umd.min.js";
  let logo = null;
  let loading = null;

  // iOS only opens the Share menu right after a tap, so the library and logo load ahead of time
  function prepare() {
    if (loading) return loading;
    const library = new Promise(function (resolve, reject) {
      if (window.jspdf) return resolve();
      const script = document.createElement("script");
      script.src = LIBRARY;
      script.onload = resolve;
      script.onerror = function () { loading = null; script.remove(); reject(new Error("Couldn't load the PDF maker. Check the connection and try again.")); };
      document.head.appendChild(script);
    });
    const picture = new Promise(function (resolve) {
      const img = new Image();
      img.onload = function () {
        const canvas = document.createElement("canvas");
        canvas.width = 480;
        canvas.height = Math.round(480 * img.naturalHeight / img.naturalWidth);
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        logo = { data: canvas.toDataURL("image/jpeg", 0.92), ratio: canvas.height / canvas.width };
        resolve();
      };
      img.onerror = resolve;   // print without the logo rather than not at all
      img.src = "images/logo.png";
    });
    loading = Promise.all([library, picture]);
    return loading;
  }

  function ready() { return Boolean(window.jspdf); }

  // The PDF's built-in font covers Western letters; swap anything else (emoji) for a space
  function clean(text) {
    return String(text == null ? "" : text).replace(/\r/g, "").replace(/[^\n\x20-\x7e\xa0-\xff–—‘’“”•…€]/g, " ");
  }

  function build(which, o, balance) {
    const doc = new window.jspdf.jsPDF({ unit: "pt", format: "letter" });
    const left = 48, right = 564, bottom = 744, width = right - left;
    const c = o.customer || {};
    const isCustomer = which === "customer";
    const isDelivery = o.fulfillment === "delivery";
    const isCatering = o.kind === "catering";
    const due = new Date(o.due_at).toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).replace(/\u202f/g, " ");
    let y = 48;

    function font(size, bold, gray) {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(size);
      doc.setTextColor(gray ? 85 : 17);
    }
    function room(height) {
      if (y + height > bottom) { doc.addPage(); y = 48; }
    }
    // Wrapped text; moves down and starts new pages as needed
    function write(text, x, maxWidth, size, bold, gray) {
      font(size, bold, gray);
      doc.splitTextToSize(clean(text), maxWidth).forEach(function (line) {
        room(size * 1.35);
        font(size, bold, gray);
        y += size * 1.35;
        doc.text(line, x, y - size * 0.3);
      });
    }
    function rule(weight, shade, from) {
      doc.setLineWidth(weight);
      doc.setDrawColor(shade);
      doc.line(from || left, y, right, y);
    }
    function total(label, amount, grand) {
      room(24);
      if (grand) { y += 4; rule(1.5, 17, 330); y += 2; }
      const size = grand ? 13 : 11;
      font(size, grand);
      y += size * 1.45;
      doc.text(clean(label), 330, y - 4);
      doc.text(amount, right, y - 4, { align: "right" });
    }

    if (isCustomer) {
      const logoWidth = 120;
      const top = y;
      if (logo) doc.addImage(logo.data, "JPEG", left, top, logoWidth, logoWidth * logo.ratio);
      y = top + 10;
      write("Food Dynasty Supermarket", left + 144, 360, 13, true);
      write("1071 Bay St, Staten Island, NY 10305", left + 144, 360, 11);
      write("(718) 816-1100 · fooddynastymarket.com", left + 144, 360, 11);
      y = Math.max(y, top + (logo ? logoWidth * logo.ratio : 0)) + 10;
      rule(2.5, 17);
      y += 12;
      write("Catering Order Confirmation", left, width, 19, true);
      write("Order #" + o.id + " · Placed " + new Date(o.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }), left, width, 11, false, true);
    } else {
      write("Order #" + o.id + " · " + (isCatering ? "Catering" : "Grocery"), left, width, 22, true);
      write((isDelivery ? "Deliver" : "Pickup") + ": " + due, left, width, 15, true);
    }

    // Customer on the left, pickup or delivery on the right
    y += 12;
    const start = y;
    write("Customer", left, 240, 10, true, true);
    write((c.name || "") + "\n" + prettyPhone(c.phone), left, 240, 12);
    const leftEnd = y;
    y = start;
    write(isDelivery ? "Delivery" : "Pickup", 318, 246, 10, true, true);
    write((isCustomer ? due + "\n" : "") + (isDelivery ? o.delivery_address || "" : "At the store, 1071 Bay St"), 318, 246, 12);
    y = Math.max(y, leftEnd) + 14;

    // Items
    write("Items", left, width, 12, true);
    y += 4;
    rule(1, 120);
    y += 4;
    if (isCatering) {
      (o.items || []).forEach(function (line) {
        room(40);
        const page = doc.getNumberOfPages();
        const first = y;
        write(line.label || line.name, left, 420, 12, !isCustomer);
        if (doc.getNumberOfPages() === page) {
          font(12);
          doc.text(money(line.line_total), right, first + 12 * 1.05, { align: "right" });
        }
        if (line.choices_text) write(line.choices_text, left, 420, isCustomer ? 10 : 12, !isCustomer, isCustomer);
        if (line.note) write("Note: " + line.note, left, 420, isCustomer ? 10 : 12, false, isCustomer);
        y += 5;
        rule(0.5, 200);
        y += 4;
      });
    } else {
      String(o.items_text || "").split("\n").forEach(function (item) {
        if (!item.trim()) return;
        write(item, left, width, 13);
        y += 3;
        rule(0.5, 200);
        y += 3;
      });
    }

    // Totals: kept together on one page
    y += 6;
    if (isCatering) {
      room(130);
      total("Subtotal", money(o.subtotal));
      if (Number(o.delivery_fee)) total("Delivery fee", money(o.delivery_fee));
      total(o.tax_exempt ? "Sales tax (tax exempt)" : "NYC sales tax", money(o.tax));
      total("Total", money(o.total), true);
      if (isCustomer || Number(o.deposit_paid)) {
        total("Deposit paid", money(o.deposit_paid));
        total("Balance due", money(isCustomer ? balance : Math.max(0, balance)), true);
      }
    } else if (o.source === "instore") {
      write("Paid in store", left, width, 12, true);
    } else if (Number(o.total)) {
      total("Register total", money(o.total), true);
    }

    y += 10;
    if (!isCustomer && o.payment_method && o.source !== "instore") write("Payment: " + o.payment_method, left, width, 12);
    if (o.notes) write("Notes: " + o.notes, left, width, 12, !isCustomer);

    if (isCustomer) {
      const when = isDelivery ? "delivery" : "pickup";
      y += 10;
      room(110);
      write("Good to know", left, width, 10, true);
      ["Changes or cancellations must be made at least 3 days before " + when + ".",
       "Cancelled credit card orders have a 10% cancellation fee.",
       "Hot trays come fully cooked: heat at 350°F for about 30 minutes (2 hours in chafing racks).",
       "Rack and board deposits are refunded when returned within 1 week."
      ].forEach(function (text) { write("• " + text, left, width, 10); });
      y += 10;
      write("Thank you for choosing Food Dynasty!", left, width, 12, true);
    }
    return doc.output("blob");
  }

  // Opens the phone's Share menu with the PDF ("Print" is in that menu)
  async function share(which, order, balance) {
    const name = "Order-" + order.id + (which === "customer" ? "-customer" : "-kitchen") + "-copy.pdf";
    const file = new File([build(which, order, balance)], name, { type: "application/pdf" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
      } catch (error) {
        if (error.name !== "AbortError") throw error;   // closing the menu isn't a problem
      }
      return;
    }
    // Older iPhones without file sharing: open the PDF itself
    const url = URL.createObjectURL(file);
    window.open(url, "_blank");
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }

  return { prepare: prepare, ready: ready, build: build, share: share };
})();

// Get it ready as soon as the home-screen app opens
if (window.navigator.standalone === true) PdfCopy.prepare().catch(function () { /* tried again on tap */ });

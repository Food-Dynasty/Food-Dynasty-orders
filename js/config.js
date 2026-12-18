/**
 * App configuration. Leave SUPABASE_URL empty to run in demo mode (localStorage).
 * The publishable key is public by design; data is protected by row-level security.
 */
const SUPABASE_URL = "https://hemdteagkpjodrnsiecw.supabase.co";
// The PUBLISHABLE key (public by design). NEVER put the "secret" / service_role key here.
const SUPABASE_ANON_KEY = "sb_publishable_Obe832C66r7F-T-cmZxs7Q_XSJQw9EI";

// Printing on iPhone: the print page lives on the website (see printCopy in js/app.js)
const PRINT_PAGE_URL = "https://fooddynastymarket.com/print-order";

// Prices and rules (keep in sync with the public website's js/order.js)
const TAX_RATE = 0.08875;            // NYC sales tax on catering (8.875%)
const CATERING_DELIVERY_FEE = 15;    // flat catering delivery fee, taxed with the order
const GROCERY_DELIVERY_MINIMUM = 50; // phone grocery deliveries need at least $50
const GROCERY_DELIVERY_FEE = 0;

-- Tax-exempt orders: staff tick "Tax exempt" when a customer gives an exemption
-- form (a church, school or other exempt organization). The order is saved with
-- $0 tax and this flag, which shows on the order screen and the customer copy.
-- Run once in the Supabase SQL editor. Existing orders default to not exempt.

alter table public.orders
  add column if not exists tax_exempt boolean not null default false;

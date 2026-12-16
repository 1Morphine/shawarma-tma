alter table orders
  add column if not exists payment_type text
    check (payment_type is null or payment_type in ('cash', 'card', 'qr', 'transfer'));

create table if not exists categories (
  id serial primary key,
  name text not null,
  sort int not null default 0,
  is_hidden boolean not null default false
);

create table if not exists menu_items (
  id serial primary key,
  category_id int not null references categories(id) on delete restrict,
  name text not null,
  description text not null default '',
  photo_url text,
  price int not null check (price >= 0),
  is_available boolean not null default true,
  is_hidden boolean not null default false,
  sort int not null default 0
);

create table if not exists orders (
  id serial primary key,
  tg_user_id bigint not null,
  customer_name text not null,
  phone text not null,
  delivery_type text not null
    check (delivery_type in ('pickup', 'delivery')),
  address text,
  comment text not null default '',
  status text not null default 'new'
    check (status in ('new', 'accepted', 'cooking', 'delivering', 'done', 'cancelled')),
  total int not null check (total >= 0),
  notify_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists order_items (
  id serial primary key,
  order_id int not null references orders(id) on delete cascade,
  item_id int references menu_items(id) on delete set null,
  name text not null,
  price int not null check (price >= 0),
  qty int not null check (qty > 0)
);

create index if not exists idx_menu_items_category on menu_items(category_id);
create index if not exists idx_orders_tg_user on orders(tg_user_id);
create index if not exists idx_order_items_order on order_items(order_id);

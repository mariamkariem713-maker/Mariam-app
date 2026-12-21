-- =====================================================================
-- Features 4 + 5: Product catalog and categories
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run.
-- It is safe to run more than once (it will not duplicate the sample data).
-- =====================================================================

-- 1) Categories
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  created_at  timestamptz not null default now()
);

-- 2) Products: each product belongs to one category (foreign key)
create table if not exists public.products (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  description  text,
  price        numeric(10, 2) not null check (price >= 0),
  image_url    text,
  category_id  uuid references public.categories (id) on delete set null,
  created_at   timestamptz not null default now()
);

-- Makes filtering by category fast
create index if not exists products_category_id_idx on public.products (category_id);

-- 3) Security: everyone can READ the catalog, nobody can change it from the app
alter table public.categories enable row level security;
alter table public.products   enable row level security;

drop policy if exists "Anyone can read categories" on public.categories;
drop policy if exists "Anyone can read products"   on public.products;

create policy "Anyone can read categories"
  on public.categories for select
  to anon, authenticated
  using (true);

create policy "Anyone can read products"
  on public.products for select
  to anon, authenticated
  using (true);

grant select on public.categories to anon, authenticated;
grant select on public.products   to anon, authenticated;

-- 4) Sample data (only inserted if the tables are empty)
insert into public.categories (name) values
  ('Electronics'), ('Clothing'), ('Home'), ('Books')
on conflict (name) do nothing;

insert into public.products (name, description, price, image_url, category_id)
select v.name, v.description, v.price, v.image_url, c.id
from (values
  ('Wireless Headphones', 'Over-ear Bluetooth headphones with 30-hour battery.', 79.99,  'https://placehold.co/400x400/dbeafe/1e3a8a/png?text=Headphones', 'Electronics'),
  ('Smart Watch',         'Fitness tracking, heart rate and notifications.',      129.00, 'https://placehold.co/400x400/dbeafe/1e3a8a/png?text=Smart+Watch', 'Electronics'),
  ('Power Bank 20000mAh', 'Fast-charging portable battery for phones and tablets.', 34.50, 'https://placehold.co/400x400/dbeafe/1e3a8a/png?text=Power+Bank', 'Electronics'),
  ('Bluetooth Speaker',   'Waterproof portable speaker with deep bass.',          49.90,  'https://placehold.co/400x400/dbeafe/1e3a8a/png?text=Speaker', 'Electronics'),
  ('Cotton T-Shirt',      'Soft everyday t-shirt, regular fit.',                  14.99,  'https://placehold.co/400x400/fce7f3/831843/png?text=T-Shirt', 'Clothing'),
  ('Denim Jacket',        'Classic blue denim jacket.',                           59.00,  'https://placehold.co/400x400/fce7f3/831843/png?text=Denim+Jacket', 'Clothing'),
  ('Running Sneakers',    'Lightweight shoes with cushioned sole.',               74.50,  'https://placehold.co/400x400/fce7f3/831843/png?text=Sneakers', 'Clothing'),
  ('Ceramic Mug Set',     'Set of 4 ceramic mugs, dishwasher safe.',              22.00,  'https://placehold.co/400x400/dcfce7/14532d/png?text=Mug+Set', 'Home'),
  ('LED Desk Lamp',       'Adjustable lamp with three brightness levels.',        27.80,  'https://placehold.co/400x400/dcfce7/14532d/png?text=Desk+Lamp', 'Home'),
  ('Throw Blanket',       'Warm fleece blanket for the sofa.',                    31.25,  'https://placehold.co/400x400/dcfce7/14532d/png?text=Blanket', 'Home'),
  ('Learning JavaScript', 'A practical introduction to modern JavaScript.',       24.99,  'https://placehold.co/400x400/fef9c3/713f12/png?text=JavaScript+Book', 'Books'),
  ('The Art of Cooking',  'Over 200 easy recipes for beginners.',                 18.75,  'https://placehold.co/400x400/fef9c3/713f12/png?text=Cooking+Book', 'Books')
) as v(name, description, price, image_url, category_name)
join public.categories c on c.name = v.category_name
where not exists (select 1 from public.products);

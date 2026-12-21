-- =====================================================================
-- Feature 18: QR code scanner
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run.
-- It is safe to run more than once.
-- =====================================================================

-- 1) Every product can have a QR code text (whatever text the QR code contains).
--    The same QR code can not belong to two products.
alter table public.products add column if not exists qr_code text;

create unique index if not exists products_qr_code_key
  on public.products (qr_code)
  where qr_code is not null;

-- 2) Give the 12 sample products a QR code text.
update public.products p
set qr_code = v.qr_code
from (values
  ('Wireless Headphones', 'my-app:product:wireless-headphones'),
  ('Smart Watch', 'my-app:product:smart-watch'),
  ('Power Bank 20000mAh', 'my-app:product:power-bank-20000mah'),
  ('Bluetooth Speaker', 'my-app:product:bluetooth-speaker'),
  ('Cotton T-Shirt', 'my-app:product:cotton-t-shirt'),
  ('Denim Jacket', 'my-app:product:denim-jacket'),
  ('Running Sneakers', 'my-app:product:running-sneakers'),
  ('Ceramic Mug Set', 'my-app:product:ceramic-mug-set'),
  ('LED Desk Lamp', 'my-app:product:led-desk-lamp'),
  ('Throw Blanket', 'my-app:product:throw-blanket'),
  ('Learning JavaScript', 'my-app:product:learning-javascript'),
  ('The Art of Cooking', 'my-app:product:the-art-of-cooking')
) as v(name, qr_code)
where p.name = v.name;

-- 3) Remove the old column from the first version of this feature (does nothing if it was never created)
drop index if exists public.products_barcode_key;
alter table public.products drop column if exists barcode;

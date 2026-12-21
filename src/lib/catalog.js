import { attachRatings } from './reviews';
import { supabase } from './supabase';

// Sort choices shown in the app. "column" + "ascending" feed .order()
export const SORT_OPTIONS = [
  { key: 'newest', label: 'Newest', column: 'created_at', ascending: false },
  { key: 'price_asc', label: 'Price: Low to High', column: 'price', ascending: true },
  { key: 'price_desc', label: 'Price: High to Low', column: 'price', ascending: false },
];

export const PAGE_SIZE = 10;

export async function fetchCategories() {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name')
    .order('name');
  if (error) throw error;
  return data ?? [];
}

// Makes the characters % _ and \ match literally, so typing "50%" does not act as a wildcard
function escapeLike(text) {
  return text.replace(/[\\%_]/g, '\\$&');
}

// categoryId: null = all categories
// search:     text typed in the search box ('' = no search)
// sortKey:    one of SORT_OPTIONS[].key
// page:       0 = first PAGE_SIZE products, 1 = the next PAGE_SIZE, ...
export async function fetchProducts({ categoryId = null, search = '', sortKey = 'newest', page = 0 } = {}) {
  const sort = SORT_OPTIONS.find((s) => s.key === sortKey) ?? SORT_OPTIONS[0];

  let query = supabase.from('products').select('*, categories(name)');

  if (categoryId) query = query.eq('category_id', categoryId);

  const q = search.trim();
  if (q) query = query.ilike('name', `%${escapeLike(q)}%`);

  query = query.order(sort.column, { ascending: sort.ascending });
  // Tie-breaker so products with the same price keep a stable order
  if (sort.column !== 'created_at') query = query.order('created_at', { ascending: false });
  // Last tie-breaker: products created in the same instant still get one fixed order,
  // otherwise a product could repeat or be skipped between two pages
  query = query.order('id', { ascending: true });

  // Page N = rows N*10 ... N*10+9
  query = query.range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

  const { data, error } = await query;
  if (error) throw error;
  return attachRatings(data ?? []);
}

// One product with its category name (for the details screen)
export async function fetchProduct(id) {
  const { data, error } = await supabase
    .from('products')
    .select('*, categories(name)')
    .eq('id', id)
    .single();
  if (error) {
    // PGRST116 = no row found; 22P02 = the id is not a valid uuid
    if (error.code === 'PGRST116' || error.code === '22P02') {
      const notFound = new Error('Product not found.');
      notFound.notFound = true;
      throw notFound;
    }
    throw error;
  }
  return data;
}

// Find the product whose QR code text is this. Returns { id, name } or null.
export async function fetchProductByQr(code) {
  const clean = String(code ?? '').trim();
  if (!clean) return null;
  const { data, error } = await supabase
    .from('products')
    .select('id, name')
    .eq('qr_code', clean)
    .maybeSingle();
  if (error) throw error;
  return data;
}

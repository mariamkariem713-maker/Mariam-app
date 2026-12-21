import { attachRatings } from './reviews';
import { supabase } from './supabase';

// All favourites of the signed-in user, newest first, with the product details to show them
export async function fetchWishlist() {
  const { data, error } = await supabase
    .from('wishlist_items')
    .select('product_id, created_at, products(*, categories(name))')
    .order('created_at', { ascending: false });
  if (error) throw error;

  const rows = (data ?? []).filter((row) => row.products);
  const withRatings = await attachRatings(rows.map((row) => row.products));
  return rows.map((row, i) => ({ product_id: row.product_id, created_at: row.created_at, product: withRatings[i] }));
}

// Save a favourite. If it is already saved (e.g. a double tap) this quietly does nothing.
export async function addWishlistItem(userId, productId) {
  const { error } = await supabase
    .from('wishlist_items')
    .upsert({ user_id: userId, product_id: productId }, { onConflict: 'user_id,product_id', ignoreDuplicates: true });
  if (error) throw error;
}

export async function removeWishlistItem(userId, productId) {
  const { error } = await supabase
    .from('wishlist_items')
    .delete()
    .eq('user_id', userId)
    .eq('product_id', productId);
  if (error) throw error;
}

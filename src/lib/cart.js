import { supabase } from './supabase';

// All cart rows of the signed-in user, with the product details we need to display them
export async function fetchCartItems() {
  const { data, error } = await supabase
    .from('cart_items')
    .select('product_id, qty, products(id, name, price, image_url, stock)')
    .order('created_at', { ascending: true });
  if (error) throw error;

  return (data ?? [])
    .filter((row) => row.products) // skip rows whose product no longer exists
    .map((row) => ({ product_id: row.product_id, qty: row.qty, product: row.products }));
}

// Insert the row, or update its qty if (user_id, product_id) already exists
export async function upsertCartItem(userId, productId, qty) {
  const { error } = await supabase.from('cart_items').upsert(
    { user_id: userId, product_id: productId, qty, updated_at: new Date().toISOString() },
    { onConflict: 'user_id,product_id' }
  );
  if (error) throw error;
}

export async function deleteCartItem(userId, productId) {
  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('user_id', userId)
    .eq('product_id', productId);
  if (error) throw error;
}

export async function clearCartItems(userId) {
  const { error } = await supabase.from('cart_items').delete().eq('user_id', userId);
  if (error) throw error;
}

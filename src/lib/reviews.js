import { supabase } from './supabase';

const REVIEW_COLUMNS = 'id, user_id, product_id, rating, comment, reviewer_name, created_at, updated_at';

// Average rating + number of reviews for ONE product ({ avg_rating, review_count } or null)
export async function fetchProductRating(productId) {
  const { data, error } = await supabase
    .from('product_ratings')
    .select('avg_rating, review_count')
    .eq('product_id', productId)
    .maybeSingle();
  if (error) throw error;
  return data ? { avg: Number(data.avg_rating), count: data.review_count } : null;
}

// Newest reviews first (the latest 30)
export async function fetchReviews(productId) {
  const { data, error } = await supabase
    .from('reviews')
    .select(REVIEW_COLUMNS)
    .eq('product_id', productId)
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) throw error;
  return data ?? [];
}

// The signed-in user's own review of this product (or null)
export async function fetchMyReview(productId, userId) {
  const { data, error } = await supabase
    .from('reviews')
    .select(REVIEW_COLUMNS)
    .eq('product_id', productId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// Create the review, or change it if the user already reviewed this product
// ((user_id, product_id) is unique, so the same row is updated)
export async function saveReview({ userId, productId, rating, comment }) {
  const { error } = await supabase.from('reviews').upsert(
    { user_id: userId, product_id: productId, rating, comment: comment?.trim() || null },
    { onConflict: 'user_id,product_id' }
  );
  if (error) throw error;
}

export async function deleteReview(userId, productId) {
  const { error } = await supabase.from('reviews').delete().eq('user_id', userId).eq('product_id', productId);
  if (error) throw error;
}

// Adds { rating: { avg, count } } to a list of products, using ONE extra query.
// If anything goes wrong (for example the reviews SQL was not run yet) the products
// are returned unchanged, so the catalog never breaks because of ratings.
export async function attachRatings(products) {
  if (!products?.length) return products ?? [];
  try {
    const ids = products.map((p) => p.id);
    const { data, error } = await supabase
      .from('product_ratings')
      .select('product_id, avg_rating, review_count')
      .in('product_id', ids);
    if (error) return products;

    const byId = new Map(data.map((r) => [r.product_id, { avg: Number(r.avg_rating), count: r.review_count }]));
    return products.map((p) => ({ ...p, rating: byId.get(p.id) ?? null }));
  } catch {
    return products;
  }
}

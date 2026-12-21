// Pure helpers for the wishlist list (no React, no network), so they are easy to test.
// item shape: { product_id, created_at, product }

const newestFirst = (a, b) => (a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0);

// Put an item in the list (does nothing if it is already there). Newest first.
export function withItem(items, item) {
  if (items.some((i) => i.product_id === item.product_id)) return items;
  return [item, ...items].sort(newestFirst);
}

// Take a product out of the list
export function withoutProduct(items, productId) {
  return items.some((i) => i.product_id === productId) ? items.filter((i) => i.product_id !== productId) : items;
}

export function isWished(items, productId) {
  return items.some((i) => i.product_id === productId);
}

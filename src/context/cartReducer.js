// Pure reducer: no network, no React. Easy to test.
// item shape: { product_id, qty, product: { id, name, price, image_url, stock } }

export const initialCartState = { items: [], loading: true, error: '' };

export function cartReducer(state, action) {
  switch (action.type) {
    case 'LOADING':
      return { ...state, loading: true, error: '' };

    case 'SET': // replace everything with what the database has
      return { items: action.items, loading: false, error: '' };

    case 'ERROR':
      return { ...state, loading: false, error: action.message };

    case 'ADD': {
      const { product, qty = 1 } = action;
      const exists = state.items.some((i) => i.product_id === product.id);
      return {
        ...state,
        items: exists
          ? state.items.map((i) =>
              i.product_id === product.id ? { ...i, qty: i.qty + qty, product } : i
            )
          : [...state.items, { product_id: product.id, qty, product }],
      };
    }

    case 'REMOVE':
      return { ...state, items: state.items.filter((i) => i.product_id !== action.productId) };

    case 'UPDATE_QTY':
      return {
        ...state,
        items:
          action.qty <= 0
            ? state.items.filter((i) => i.product_id !== action.productId)
            : state.items.map((i) =>
                i.product_id === action.productId ? { ...i, qty: action.qty } : i
              ),
      };

    case 'CLEAR':
      return { ...state, items: [] };

    default:
      return state;
  }
}

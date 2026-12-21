import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { useAuth } from './AuthContext';
import { cartReducer, initialCartState } from './cartReducer';
import { clearCartItems, deleteCartItem, fetchCartItems, upsertCartItem } from '../lib/cart';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [state, rawDispatch] = useReducer(cartReducer, initialCartState);

  // Always holds the newest state, even between two quick taps (before React re-renders)
  const stateRef = useRef(state);
  const dispatch = useCallback((action) => {
    stateRef.current = cartReducer(stateRef.current, action);
    rawDispatch(action);
  }, []);

  const loadToken = useRef(0); // ignores answers that arrive after the user changed

  // (Re)load the cart from Supabase
  const refresh = useCallback(async () => {
    const token = ++loadToken.current;
    if (!userId) {
      dispatch({ type: 'SET', items: [] });
      return;
    }
    dispatch({ type: 'LOADING' });
    try {
      const items = await fetchCartItems();
      if (token === loadToken.current) dispatch({ type: 'SET', items });
    } catch (e) {
      if (token === loadToken.current) dispatch({ type: 'ERROR', message: e?.message ?? 'Could not load your cart.' });
    }
  }, [userId, dispatch]);

  // Load when someone logs in, empty when they log out
  useEffect(() => {
    refresh();
  }, [refresh]);

  // If saving fails, show the real database state again and report the problem
  const failed = useCallback(
    async (e) => {
      await refresh();
      return { ok: false, reason: 'error', message: e?.message ?? 'Something went wrong.' };
    },
    [refresh]
  );

  const addItem = useCallback(
    async (product, qty = 1) => {
      if (!userId) return { ok: false, reason: 'error', message: 'Please log in first.' };
      const existing = stateRef.current.items.find((i) => i.product_id === product.id);
      const current = existing?.qty ?? 0;
      const stock = product.stock ?? existing?.product?.stock ?? Infinity;

      if (stock <= 0) return { ok: false, reason: 'out_of_stock' };
      if (current + qty > stock) return { ok: false, reason: 'stock', stock, current };

      dispatch({ type: 'ADD', product, qty });
      try {
        await upsertCartItem(userId, product.id, current + qty);
        return { ok: true, qty: current + qty };
      } catch (e) {
        return failed(e);
      }
    },
    [userId, dispatch, failed]
  );

  const updateQty = useCallback(
    async (productId, qty) => {
      const item = stateRef.current.items.find((i) => i.product_id === productId);
      if (!userId || !item) return { ok: false };
      const stock = item.product?.stock ?? Infinity;
      const next = Math.max(1, Math.min(qty, stock));
      if (next === item.qty) return { ok: true, qty: next };

      dispatch({ type: 'UPDATE_QTY', productId, qty: next });
      try {
        await upsertCartItem(userId, productId, next);
        return { ok: true, qty: next };
      } catch (e) {
        return failed(e);
      }
    },
    [userId, dispatch, failed]
  );

  const removeItem = useCallback(
    async (productId) => {
      if (!userId) return { ok: false };
      dispatch({ type: 'REMOVE', productId });
      try {
        await deleteCartItem(userId, productId);
        return { ok: true };
      } catch (e) {
        return failed(e);
      }
    },
    [userId, dispatch, failed]
  );

  const clearCart = useCallback(async () => {
    if (!userId) return { ok: false };
    dispatch({ type: 'CLEAR' });
    try {
      await clearCartItems(userId);
      return { ok: true };
    } catch (e) {
      return failed(e);
    }
  }, [userId, dispatch, failed]);

  const value = useMemo(() => {
    const totalItems = state.items.reduce((sum, i) => sum + i.qty, 0);
    const subtotal = state.items.reduce((sum, i) => sum + i.qty * Number(i.product.price), 0);
    return { ...state, totalItems, subtotal, refresh, addItem, updateQty, removeItem, clearCart };
  }, [state, refresh, addItem, updateQty, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}

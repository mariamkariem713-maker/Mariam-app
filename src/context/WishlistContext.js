import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { addWishlistItem, fetchWishlist, removeWishlistItem } from '../lib/wishlist';
import { isWished as isWishedIn, withItem, withoutProduct } from '../lib/wishlistState';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [items, setItemsState] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // itemsRef always holds the newest list, even between two quick taps (before React re-renders)
  const itemsRef = useRef([]);
  const setItems = useCallback((updater) => {
    itemsRef.current = updater(itemsRef.current);
    setItemsState(itemsRef.current);
  }, []);

  const queues = useRef(new Map()); // per product: requests run one after the other
  const loadToken = useRef(0);

  const refresh = useCallback(async () => {
    const token = ++loadToken.current;
    if (!userId) {
      setItems(() => []);
      setError('');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const rows = await fetchWishlist();
      if (token === loadToken.current) setItems(() => rows);
    } catch (e) {
      if (token === loadToken.current) setError(e?.message ?? 'Could not load your wishlist.');
    } finally {
      if (token === loadToken.current) setLoading(false);
    }
  }, [userId, setItems]);

  // Load when someone logs in, empty when they log out
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Heart tapped: change the screen FIRST (optimistic), then tell the database.
  // If the database says no, undo the change (rollback).
  const toggle = useCallback(
    (product) => {
      if (!userId) return Promise.resolve({ ok: false, message: 'Please log in first.' });

      const want = !isWishedIn(itemsRef.current, product.id); // the state the user asked for
      const removedItem = itemsRef.current.find((i) => i.product_id === product.id);
      const newItem = { product_id: product.id, created_at: new Date().toISOString(), product };

      // 1) optimistic update
      setItems((list) => (want ? withItem(list, newItem) : withoutProduct(list, product.id)));

      // 2) request (queued behind any earlier request for the same product)
      const run = async () => {
        try {
          if (want) await addWishlistItem(userId, product.id);
          else await removeWishlistItem(userId, product.id);
          return { ok: true, wished: want };
        } catch (e) {
          // 3) rollback
          setItems((list) => (want ? withoutProduct(list, product.id) : withItem(list, removedItem ?? newItem)));
          return { ok: false, message: e?.message ?? 'Could not update your wishlist.' };
        }
      };
      const previous = queues.current.get(product.id) ?? Promise.resolve();
      const next = previous.then(run);
      queues.current.set(product.id, next);
      return next;
    },
    [userId, setItems]
  );

  const wishedIds = useMemo(() => new Set(items.map((i) => i.product_id)), [items]);
  const isWished = useCallback((productId) => wishedIds.has(productId), [wishedIds]);

  const value = useMemo(
    () => ({ items, count: items.length, loading, error, refresh, toggle, isWished }),
    [items, loading, error, refresh, toggle, isWished]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside <WishlistProvider>');
  return ctx;
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import CategoryChips from '../../src/components/CategoryChips';
import ProductCard from '../../src/components/ProductCard';
import SearchBar from '../../src/components/SearchBar';
import SortPills from '../../src/components/SortPills';
import { PAGE_SIZE, fetchCategories, fetchProducts } from '../../src/lib/catalog';
import { Text } from '../../src/components/Themed';
import { useThemedStyles } from '../../src/theme/ThemeContext';

const DEBOUNCE_MS = 400;

export default function HomeScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const [categories, setCategories] = useState([]);
  const [selectedId, setSelectedId] = useState(null); // null = All
  const [sortKey, setSortKey] = useState('newest');

  const [query, setQuery] = useState(''); // what the user typed (updates instantly)
  const [debouncedQuery, setDebouncedQuery] = useState(''); // what we search for (400 ms after typing stops)

  const [products, setProducts] = useState([]);
  const [hasMore, setHasMore] = useState(true); // false once a page comes back with fewer than PAGE_SIZE rows
  const [loading, setLoading] = useState(true); // first page / filter change
  const [loadingMore, setLoadingMore] = useState(false); // next page (footer spinner)
  const [moreError, setMoreError] = useState(false);
  const [refreshing, setRefreshing] = useState(false); // pull to refresh
  const [error, setError] = useState('');

  const requestId = useRef(0); // changes on every reload, so outdated responses are ignored
  const pageRef = useRef(0); // last page that was loaded
  const loadingMoreRef = useRef(false); // stops onEndReached from starting the same page twice

  // Debounce: wait 400 ms after the last keystroke; typing again cancels the timer
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  // Load page 0 and replace the list (first load, filter change, pull to refresh)
  const loadFirstPage = useCallback(async () => {
    const id = ++requestId.current;
    loadingMoreRef.current = false;
    setLoadingMore(false);
    setMoreError(false);
    setError('');
    try {
      const rows = await fetchProducts({ categoryId: selectedId, search: debouncedQuery, sortKey, page: 0 });
      if (id !== requestId.current) return;
      pageRef.current = 0;
      setProducts(rows);
      setHasMore(rows.length === PAGE_SIZE); // fewer than 10 rows = that was everything
    } catch (e) {
      if (id === requestId.current) setError(e?.message ?? 'Could not load products.');
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [selectedId, debouncedQuery, sortKey]);

  // Load the next page and add it to the end of the list
  const loadMore = useCallback(async () => {
    if (loading || refreshing || loadingMoreRef.current || !hasMore || error) return;

    loadingMoreRef.current = true;
    setLoadingMore(true);
    setMoreError(false);
    const id = requestId.current;
    const nextPage = pageRef.current + 1;
    try {
      const rows = await fetchProducts({ categoryId: selectedId, search: debouncedQuery, sortKey, page: nextPage });
      if (id !== requestId.current) return; // filters changed while loading: drop this result
      pageRef.current = nextPage;
      setProducts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...rows.filter((r) => !seen.has(r.id))];
      });
      setHasMore(rows.length === PAGE_SIZE);
    } catch {
      if (id === requestId.current) setMoreError(true);
    } finally {
      if (id === requestId.current) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  }, [loading, refreshing, hasMore, error, selectedId, debouncedQuery, sortKey]);

  // Categories: load once
  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch((e) => setError(e?.message ?? 'Could not load categories.'));
  }, []);

  // Reload from page 0 whenever the category, the (debounced) search or the sort changes
  useEffect(() => {
    setLoading(true);
    loadFirstPage();
  }, [loadFirstPage]);

  const onRefresh = () => {
    setRefreshing(true);
    loadFirstPage();
  };

  const clearSearch = () => {
    setQuery('');
    setDebouncedQuery(''); // no need to wait when clearing
  };

  const searching = debouncedQuery.trim().length > 0;

  const renderFooter = () => {
    if (loadingMore) {
      return (
        <View style={styles.footer}>
          <ActivityIndicator />
        </View>
      );
    }
    if (moreError) {
      return (
        <Pressable style={styles.footer} onPress={loadMore}>
          <Text style={styles.footerError}>Couldn't load more. Tap to try again.</Text>
        </Pressable>
      );
    }
    if (!hasMore && products.length > 0) {
      return (
        <View style={styles.footer}>
          <Text style={styles.footerText}>You've reached the end</Text>
        </View>
      );
    }
    return null;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.searchRow}>
          <View style={{ flex: 1 }}>
            <SearchBar value={query} onChangeText={setQuery} onClear={clearSearch} />
          </View>
          <Pressable style={styles.scanButton} onPress={() => router.push('/scanner')} accessibilityLabel="Scan a QR code">
            <Ionicons name="qr-code-outline" size={24} color="#fff" />
          </Pressable>
        </View>
        <CategoryChips categories={categories} selectedId={selectedId} onSelect={setSelectedId} />
        <SortPills selectedKey={sortKey} onSelect={setSortKey} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" />
        </View>
      ) : error && products.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <Pressable
            style={styles.retry}
            onPress={() => {
              setLoading(true);
              loadFirstPage();
            }}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(i) => i.id}
          numColumns={2}
          renderItem={({ item }) => <ProductCard product={item} />}
          contentContainerStyle={styles.list}
          refreshing={refreshing}
          onRefresh={onRefresh}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={renderFooter}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListEmptyComponent={
            <Text style={styles.empty}>
              {searching ? `No products match "${debouncedQuery.trim()}".` : 'No products in this category yet.'}
            </Text>
          }
        />
      )}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  header: { backgroundColor: '#fff' },
  searchRow: { flexDirection: 'row', alignItems: 'flex-end' },
  scanButton: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#2563eb', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  list: { padding: 6, flexGrow: 1 },
  empty: { textAlign: 'center', color: '#6b7280', marginTop: 40 },
  footer: { paddingVertical: 20, alignItems: 'center' },
  footerText: { color: '#9ca3af' },
  footerError: { color: '#dc2626' },
  error: { color: '#dc2626', textAlign: 'center' },
  retry: { backgroundColor: '#2563eb', borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24 },
  retryText: { color: '#fff', fontWeight: '600' },
});

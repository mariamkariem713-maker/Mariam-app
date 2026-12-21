import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Pressable, StyleSheet, View } from 'react-native';
import * as Location from 'expo-location';
import MapView, { Marker } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import Loading from '../../src/components/Loading';
import { fetchBranches, formatDistance, sortByDistance } from '../../src/lib/branches';
import { Text } from '../../src/components/Themed';
import { useThemedStyles } from '../../src/theme/ThemeContext';

// Cairo: shown if we know nothing else
const DEFAULT_REGION = { latitude: 30.0444, longitude: 31.2357, latitudeDelta: 0.5, longitudeDelta: 0.5 };
const EDGE = { top: 70, right: 60, bottom: 70, left: 60 };

export default function StoresScreen() {
  const styles = useThemedStyles(baseStyles);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 'checking' | 'granted' | 'denied' | 'unavailable' (permission ok but no GPS position)
  const [locStatus, setLocStatus] = useState('checking');
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [position, setPosition] = useState(null); // { latitude, longitude }

  const [selectedId, setSelectedId] = useState(null);
  const [mapReady, setMapReady] = useState(false);
  const mapRef = useRef(null);
  const listRef = useRef(null);

  // Branches from Supabase
  const loadBranches = useCallback(async () => {
    setError('');
    try {
      setBranches(await fetchBranches());
    } catch (e) {
      setError(e?.message ?? 'Could not load the stores.');
    } finally {
      setLoading(false);
    }
  }, []);

  // 1) ask for permission (foreground only)  2) read the current position
  const locate = useCallback(async () => {
    setLocStatus('checking');
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      setCanAskAgain(perm.canAskAgain);
      if (perm.status !== 'granted') return setLocStatus('denied');

      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setPosition({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      setLocStatus('granted');
    } catch {
      setLocStatus('unavailable'); // for example the phone's location switch is off
    }
  }, []);

  useEffect(() => {
    loadBranches();
    locate();
  }, [loadBranches, locate]);

  // Nearest first (name order when we do not know where the user is)
  const sorted = useMemo(() => sortByDistance(branches, position), [branches, position]);

  // Zoom the map to show the user and the 3 nearest stores
  useEffect(() => {
    if (!mapReady || sorted.length === 0) return;
    const points = sorted.slice(0, 3).map((b) => ({ latitude: b.latitude, longitude: b.longitude }));
    if (position) points.push(position);
    mapRef.current?.fitToCoordinates(points, { edgePadding: EDGE, animated: true });
  }, [mapReady, sorted, position]);

  const select = (branch, { scrollList } = {}) => {
    setSelectedId(branch.id);
    mapRef.current?.animateToRegion(
      { latitude: branch.latitude, longitude: branch.longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 },
      400
    );
    if (scrollList) {
      const index = sorted.findIndex((b) => b.id === branch.id);
      if (index >= 0) listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
    }
  };

  const openDirections = (b) =>
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${b.latitude},${b.longitude}`);

  if (loading) return <Loading />;

  if (error && branches.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>
        <Pressable style={styles.button} onPress={() => { setLoading(true); loadBranches(); }}>
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={DEFAULT_REGION}
        showsUserLocation={locStatus === 'granted'}
        showsMyLocationButton={locStatus === 'granted'}
        onMapReady={() => setMapReady(true)}
      >
        {sorted.map((b, i) => (
          <Marker
            key={b.id}
            coordinate={{ latitude: b.latitude, longitude: b.longitude }}
            title={b.name}
            description={b.distanceKm != null ? `${formatDistance(b.distanceKm)} away` : b.address}
            pinColor={b.id === selectedId ? 'blue' : i === 0 && position ? 'green' : 'red'}
            onPress={() => select(b, { scrollList: true })}
          />
        ))}
      </MapView>

      {/* Location problems: the list still works, only the distances are missing */}
      {locStatus === 'checking' && (
        <View style={styles.banner}>
          <ActivityIndicator size="small" />
          <Text style={styles.bannerText}>Finding your location...</Text>
        </View>
      )}
      {locStatus === 'denied' && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>Location is off, so stores are not sorted by distance.</Text>
          <Pressable onPress={canAskAgain ? locate : () => Linking.openSettings()}>
            <Text style={styles.link}>{canAskAgain ? 'Allow' : 'Settings'}</Text>
          </Pressable>
        </View>
      )}
      {locStatus === 'unavailable' && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>Could not get your position. Is location switched on?</Text>
          <Pressable onPress={locate}>
            <Text style={styles.link}>Try again</Text>
          </Pressable>
        </View>
      )}

      <FlatList
        ref={listRef}
        style={styles.list}
        contentContainerStyle={{ padding: 12, gap: 10 }}
        data={sorted}
        keyExtractor={(b) => b.id}
        ListEmptyComponent={<Text style={styles.empty}>No stores yet.</Text>}
        onScrollToIndexFailed={() => {}}
        renderItem={({ item: b, index }) => (
          <Pressable style={[styles.card, b.id === selectedId && styles.cardSelected]} onPress={() => select(b)}>
            <View style={styles.cardTop}>
              <Text style={styles.name}>{index === 0 && position ? 'Nearest: ' : ''}{b.name}</Text>
              {b.distanceKm != null && <Text style={styles.distance}>{formatDistance(b.distanceKm)}</Text>}
            </View>
            <Text style={styles.address}>{b.address}</Text>
            {!!b.opening_hours && <Text style={styles.meta}>Open {b.opening_hours}</Text>}
            <View style={styles.cardButtons}>
              {!!b.phone && (
                <Pressable style={styles.smallButton} onPress={() => Linking.openURL(`tel:${b.phone.replace(/\s/g, '')}`)}>
                  <Ionicons name="call-outline" size={16} color="#2563eb" />
                  <Text style={styles.smallText}>Call</Text>
                </Pressable>
              )}
              <Pressable style={styles.smallButton} onPress={() => openDirections(b)}>
                <Ionicons name="navigate-outline" size={16} color="#2563eb" />
                <Text style={styles.smallText}>Directions</Text>
              </Pressable>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  map: { height: '45%' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12, backgroundColor: '#fff' },
  error: { color: '#dc2626', textAlign: 'center' },
  button: { backgroundColor: '#2563eb', borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24 },
  buttonText: { color: '#fff', fontWeight: '700' },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fef3c7', paddingHorizontal: 12, paddingVertical: 8 },
  bannerText: { flex: 1, color: '#92400e', fontSize: 13 },
  link: { color: '#2563eb', fontWeight: '700' },
  list: { flex: 1, backgroundColor: '#f9fafb' },
  empty: { textAlign: 'center', color: '#6b7280', marginTop: 24 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 4, borderWidth: 1, borderColor: '#e5e7eb' },
  cardSelected: { borderColor: '#2563eb', borderWidth: 2 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  name: { flex: 1, fontWeight: '700', fontSize: 16, color: '#111827' },
  distance: { fontWeight: '700', color: '#16a34a' },
  address: { color: '#4b5563' },
  meta: { color: '#6b7280', fontSize: 13 },
  cardButtons: { flexDirection: 'row', gap: 10, marginTop: 8 },
  smallButton: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: '#2563eb', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 12 },
  smallText: { color: '#2563eb', fontWeight: '600' },
});

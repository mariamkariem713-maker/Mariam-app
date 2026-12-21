import { supabase } from './supabase';

const EARTH_RADIUS_KM = 6371;
const toRad = (deg) => (deg * Math.PI) / 180;

// Haversine formula: straight-line distance in km between two points on the Earth
export function haversineKm(lat1, lon1, lat2, lon2) {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

// Adds distanceKm to every branch and sorts nearest first.
// Without a user position the branches are only sorted by name.
export function sortByDistance(branches, position) {
  if (!position) {
    return [...branches].sort((a, b) => a.name.localeCompare(b.name)).map((b) => ({ ...b, distanceKm: null }));
  }
  return branches
    .map((b) => ({ ...b, distanceKm: haversineKm(position.latitude, position.longitude, b.latitude, b.longitude) }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export function formatDistance(km) {
  if (km == null) return '';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

export async function fetchBranches() {
  const { data, error } = await supabase
    .from('branches')
    .select('id, name, address, phone, opening_hours, latitude, longitude')
    .order('name');
  if (error) throw error;
  return data ?? [];
}

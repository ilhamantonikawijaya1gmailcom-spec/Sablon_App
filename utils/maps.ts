// Util peta: tipe koordinat, wilayah awal (sekitar Malang), dan link Google Maps.

export type LatLng = { latitude: number; longitude: number };

// Wilayah awal peta: sekitar Tlogomas / UMM, Malang.
export const DEFAULT_REGION = {
  latitude: -7.921,
  longitude: 112.59,
  latitudeDelta: 0.03,
  longitudeDelta: 0.03,
};

export const hasCoords = (
  v: { latitude?: number | null; longitude?: number | null } | null | undefined,
): v is { latitude: number; longitude: number } =>
  v != null &&
  typeof v.latitude === 'number' &&
  typeof v.longitude === 'number' &&
  Number.isFinite(v.latitude) &&
  Number.isFinite(v.longitude);

// Link Google Maps untuk membuka titik lokasi (tidak butuh API key).
export const gmapsUrl = (lat: number, lng: number) =>
  `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

export const formatCoords = (v: LatLng) => `${v.latitude.toFixed(5)}, ${v.longitude.toFixed(5)}`;

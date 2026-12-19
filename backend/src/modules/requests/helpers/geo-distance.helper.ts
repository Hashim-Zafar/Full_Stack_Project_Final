import { GeoPoint } from '../types/geo-point';

const EARTH_RADIUS_KM = 6371;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Great-circle (haversine) distance in kilometres. */
export function distanceKm(from: GeoPoint, to: GeoPoint): number {
  const dLat = toRadians(to.latitude - from.latitude);
  const dLon = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) * Math.cos(toRadians(to.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

/** Providers without a configured location cannot be checked and are treated as out of range. */
export function isWithinServiceRadius(
  provider: { latitude: number | null; longitude: number | null; serviceRadiusKm: number },
  point: GeoPoint,
): boolean {
  if (provider.latitude === null || provider.longitude === null) return false;
  const origin = { latitude: provider.latitude, longitude: provider.longitude };
  return distanceKm(origin, point) <= provider.serviceRadiusKm;
}

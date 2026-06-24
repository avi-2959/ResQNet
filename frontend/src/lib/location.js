export const toRad = (value) => (value * Math.PI) / 180;

export const getDistanceKm = (source, target) => {
  if (
    typeof source?.lat !== "number" ||
    typeof source?.lng !== "number" ||
    typeof target?.lat !== "number" ||
    typeof target?.lng !== "number"
  ) {
    return null;
  }

  const earthRadius = 6371;
  const deltaLat = toRad(target.lat - source.lat);
  const deltaLng = toRad(target.lng - source.lng);
  const startLat = toRad(source.lat);
  const endLat = toRad(target.lat);

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2) * Math.cos(startLat) * Math.cos(endLat);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadius * c;
};

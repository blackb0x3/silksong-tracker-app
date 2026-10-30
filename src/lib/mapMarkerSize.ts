const BASE_RADIUS_PIXELS = 9;
const MIN_RADIUS_PIXELS = 1;
const MAX_RADIUS_PIXELS = 18;

/** Sublinear growth keeps zoomed-in markers readable without covering the map.
 * Hit targets retain the previous 18px diameter even at the visual minimum. */
export function mapMarkerSize(scale: number) {
  if (!Number.isFinite(scale) || scale <= 0) return null;
  const radiusPixels = Math.max(MIN_RADIUS_PIXELS, Math.min(MAX_RADIUS_PIXELS, BASE_RADIUS_PIXELS * Math.sqrt(scale)));
  return {
    radius: radiusPixels / scale,
    hitRadius: Math.max(BASE_RADIUS_PIXELS, radiusPixels) / scale,
    fontSize: radiusPixels * 14 / 9 / scale,
  };
}

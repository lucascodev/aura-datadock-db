const HUE_STEPS = 360;
const HASH_MULTIPLIER = 31;

// The same driver always gets the same color, without a palette to keep in sync with the catalog.
export function monogramHue(driverId: string): number {
  return [...driverId].reduce((hash, char) => (hash * HASH_MULTIPLIER + char.charCodeAt(0)) % HUE_STEPS, 0);
}

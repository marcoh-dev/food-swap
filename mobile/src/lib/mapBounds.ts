import type { LngLatBounds } from "@maplibre/maplibre-react-native";

/** Whether a position lies within the bounds (west, south, east, north), edges included. */
export function isInsideBounds(
	[west, south, east, north]: LngLatBounds,
	longitude: number,
	latitude: number,
): boolean {
	return longitude >= west && longitude <= east && latitude >= south && latitude <= north;
}

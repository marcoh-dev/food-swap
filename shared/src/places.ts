import type { Place } from "./types/index.ts";

export function formatPlace(place: Pick<Place, "postalCode" | "name">) {
	return place.postalCode ? `${place.postalCode} ${place.name}` : place.name;
}

const COORDINATE_DECIMALS = 3;

/** Rounds a coordinate to 3 decimals (~100 m), so the exact position isn't sent to the backend. */
export function roundCoordinate(value: number) {
	const factor = 10 ** COORDINATE_DECIMALS;
	return Math.round(value * factor) / factor;
}

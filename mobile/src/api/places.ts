import type { Place } from "@food-swap/shared/types";

import { get, post } from "@/api/request";

export const PLACES_QUERY_KEY = ["places"];

/** Places with a postal code whose name or postal code starts with `query`. */
export function searchPlaces(query: string, signal: AbortSignal) {
	const params = new URLSearchParams({ q: query, withPostalCode: "true" });
	return get<Place[]>(`/places?${params.toString()}`, signal);
}

/** The place with the given slug, e.g. from a search in the URL. */
export function fetchPlace(slug: string, signal: AbortSignal) {
	return get<Place>(`/places/${encodeURIComponent(slug)}`, signal);
}

/** The place closest to the given coordinates. */
export function findNearestPlace(lat: number, lng: number) {
	return post<Place>("/places/nearest", { lat, lng });
}

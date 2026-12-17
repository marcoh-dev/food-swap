import type { PaginatedListingsResponse } from "@food-swap/shared/types";

import { LISTINGS_LIST_QUERY_KEY, type ListingsQuery } from "@/api/listings";
import { del, get, putWithoutResponse } from "@/api/request";

/** The IDs of the user's Favoriten, to show the tomato as saved in every list. */
export const FAVORITE_IDS_QUERY_KEY = ["favorites", "ids"];

/** For checking whether a tap on a tomato is still being saved. */
export const TOGGLE_FAVORITE_MUTATION_KEY = ["favorites", "toggle"];

// Under the list key, so editing or deleting a listing also reloads the Favoriten
export const FAVORITES_LIST_QUERY_KEY = [...LISTINGS_LIST_QUERY_KEY, "favorites"];

/** The user's Favoriten; "newest" means newest saved. */
export function fetchFavorites(page: number, { sort }: ListingsQuery, signal: AbortSignal) {
	const params = new URLSearchParams({ sort, page: String(page) });
	return get<PaginatedListingsResponse>(`/saved-listings?${params.toString()}`, signal);
}

export function fetchFavoriteIds(signal: AbortSignal) {
	return get<string[]>("/saved-listings/ids", signal);
}

export function addFavorite(listingId: string) {
	return putWithoutResponse(`/saved-listings/${listingId}`);
}

export function removeFavorite(listingId: string) {
	return del(`/saved-listings/${listingId}`);
}

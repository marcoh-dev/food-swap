import type { PaginatedListingsResponse, SortOption } from "@food-swap/shared/types";

import { env } from "@/env";

import { fetchAPI } from "./fetchAPI";

/** The user's Favoriten; "newest" means newest saved. */
export async function getFavorites({
	page = 1,
	sort = "newest",
}: {
	page?: number;
	sort?: SortOption;
}): Promise<PaginatedListingsResponse> {
	const response = await fetchAPI(
		env.NEXT_PUBLIC_FOODSWAP_API_URL + `/saved-listings?page=${page}&sort=${sort}`,
		{ cache: "no-store" },
	);
	if (!response.ok) throw new Error(`getFavorites failed: ${response.status}`);
	return response.json();
}

export async function getFavoriteIds(): Promise<string[]> {
	const response = await fetchAPI(env.NEXT_PUBLIC_FOODSWAP_API_URL + "/saved-listings/ids", {
		cache: "no-store",
	});
	if (!response.ok) throw new Error(`getFavoriteIds failed: ${response.status}`);
	return response.json();
}

export async function addFavorite(listingId: string): Promise<void> {
	const response = await fetchAPI(
		env.NEXT_PUBLIC_FOODSWAP_API_URL + `/saved-listings/${listingId}`,
		{ method: "PUT" },
	);
	if (!response.ok) throw new Error(`addFavorite failed: ${response.status}`);
}

export async function removeFavorite(listingId: string): Promise<void> {
	const response = await fetchAPI(
		env.NEXT_PUBLIC_FOODSWAP_API_URL + `/saved-listings/${listingId}`,
		{ method: "DELETE" },
	);
	if (!response.ok) throw new Error(`removeFavorite failed: ${response.status}`);
}

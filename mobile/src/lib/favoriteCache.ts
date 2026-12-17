import type { ListingResponse, PaginatedListingsResponse } from "@food-swap/shared/types";
import type { InfiniteData, QueryClient } from "@tanstack/react-query";

import { FAVORITE_IDS_QUERY_KEY } from "@/api/favorites";
import { listingQueryKey, LISTINGS_LIST_QUERY_KEY } from "@/api/listings";

type LoadedList = InfiniteData<PaginatedListingsResponse>;

/** Adds a listing to the loaded IDs of the Favoriten or removes it, which changes its tomato. */
export function setFavorite(queryClient: QueryClient, listingId: string, isFavorite: boolean) {
	queryClient.setQueryData<string[]>(FAVORITE_IDS_QUERY_KEY, (ids = []) => {
		const others = ids.filter((id) => id !== listingId);
		return isFavorite ? [...others, listingId] : others;
	});
}

/**
 * Changes how many users saved a listing in all loaded lists and on the detail screen. Other
 * listings stay the same objects, so their cards don't re-render.
 */
export function updateFavoriteCount(
	queryClient: QueryClient,
	listingId: string,
	update: (count: number) => number,
) {
	const updateListing = (listing: ListingResponse) =>
		listing.id === listingId
			? { ...listing, favoriteCount: update(listing.favoriteCount) }
			: listing;

	const lists = queryClient
		.getQueryCache()
		.findAll({ queryKey: LISTINGS_LIST_QUERY_KEY })
		.filter((query) =>
			// The map's query has no pages, and the map doesn't show the number
			(query.state.data as LoadedList | undefined)?.pages?.some((page) =>
				page.data.some((listing) => listing.id === listingId),
			),
		);

	for (const { queryKey, state } of lists) {
		queryClient.setQueryData<LoadedList>(
			queryKey,
			(list) =>
				list && {
					...list,
					pages: list.pages.map((page) => ({
						...page,
						data: page.data.map(updateListing),
					})),
				},
			// Still as old as when it was loaded, so it reloads as usual
			{ updatedAt: state.dataUpdatedAt },
		);
	}

	const detailKey = listingQueryKey(listingId);
	queryClient.setQueryData<ListingResponse>(
		detailKey,
		(listing) => listing && updateListing(listing),
		{ updatedAt: queryClient.getQueryState(detailKey)?.dataUpdatedAt },
	);
}

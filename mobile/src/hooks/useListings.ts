import type { ListingResponse, PaginatedListingsResponse } from "@food-swap/shared/types";
import {
	type InfiniteData,
	keepPreviousData,
	useInfiniteQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useMemo } from "react";

import { FAVORITES_LIST_QUERY_KEY, fetchFavorites } from "@/api/favorites";
import {
	fetchListings,
	fetchUserListings,
	LISTINGS_LIST_QUERY_KEY,
	type ListingsQuery,
} from "@/api/listings";

type ListingsData = InfiniteData<PaginatedListingsResponse, number>;

// When a listing is added between loading two pages, the next page repeats the last listing of
// the previous one; it's only shown once
function uniqueById(pages: PaginatedListingsResponse[]): ListingResponse[] {
	const seen = new Set<string>();
	return pages
		.flatMap((page) => page.data)
		.filter((listing) => {
			if (seen.has(listing.id)) return false;
			seen.add(listing.id);
			return true;
		});
}

/**
 * The offers list, a user's listings (`userId`) or the Favoriten (`favorites`) in the given
 * order, optionally filtered by a search term, a place and a category, loaded page by page.
 * `listings` are all loaded listings without duplicates; `reload` loads the first page again
 * (pull to refresh, try again).
 */
export function useListings(listingsQuery: ListingsQuery) {
	const queryClient = useQueryClient();
	const queryKey = [
		...(listingsQuery.favorites ? FAVORITES_LIST_QUERY_KEY : LISTINGS_LIST_QUERY_KEY),
		listingsQuery,
	];
	const query = useInfiniteQuery({
		queryKey,
		queryFn: ({ pageParam, signal }) => {
			if (listingsQuery.favorites) return fetchFavorites(pageParam, listingsQuery, signal);
			if (listingsQuery.userId) {
				return fetchUserListings(listingsQuery.userId, pageParam, listingsQuery, signal);
			}
			return fetchListings(pageParam, listingsQuery, signal);
		},
		initialPageParam: 1,
		placeholderData: keepPreviousData,
		getNextPageParam: (lastPage) =>
			lastPage.meta.page < lastPage.meta.totalPages ? lastPage.meta.page + 1 : undefined,
	});

	const listings = useMemo(() => (query.data ? uniqueById(query.data.pages) : []), [query.data]);

	async function reload() {
		// Refetching an infinite query reloads every loaded page one after another; starting over
		// with the first page is faster, and scrolling loads the rest again
		queryClient.setQueryData<ListingsData>(queryKey, (current) =>
			current
				? { pages: current.pages.slice(0, 1), pageParams: current.pageParams.slice(0, 1) }
				: current,
		);
		await query.refetch();
	}

	return {
		...query,
		listings,
		reload,
	};
}

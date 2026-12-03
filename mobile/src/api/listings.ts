import { toNewListing } from "@food-swap/shared/listing-payload";
import type { ListingFormValues } from "@food-swap/shared/schemas/listing";
import type {
	ListingResponse,
	PaginatedListingsResponse,
	SortOption,
} from "@food-swap/shared/types";

import { get, post } from "@/api/request";

export const LISTINGS_QUERY_KEY = ["listings"];
export const LISTINGS_LIST_QUERY_KEY = [...LISTINGS_QUERY_KEY, "list"];

/** Everything the offers list is loaded by: its order and, optionally, a search term, place and category. */
export type ListingsQuery = { sort: SortOption; term?: string; place?: string; category?: string };

export function fetchListings(
	page: number,
	{ sort, term, place, category }: ListingsQuery,
	signal: AbortSignal,
) {
	const params = new URLSearchParams({ sort, page: String(page) });
	if (term) params.set("term", term);
	// The place's slug (e.g. "20095-hamburg"); the backend filters by it
	if (place) params.set("place", place);
	// The category's slug (e.g. "gemuese"); the backend filters by it
	if (category) params.set("category", category);
	return get<PaginatedListingsResponse>(`/listings?${params.toString()}`, signal);
}

export function fetchListing(id: string, signal: AbortSignal) {
	return get<ListingResponse>(`/listings/${id}`, signal);
}

export function createListing(values: ListingFormValues) {
	return post<ListingResponse>("/listings", toNewListing(values, values.endDate));
}

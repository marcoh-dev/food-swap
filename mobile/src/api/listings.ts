import { toNewListing } from "@food-swap/shared/listing-payload";
import type { ListingFormValues } from "@food-swap/shared/schemas/listing";
import type {
	ListingResponse,
	ListingStatus,
	PaginatedListingsResponse,
	SortOption,
} from "@food-swap/shared/types";

import { del, get, patch, patchWithoutResponse, post } from "@/api/request";

export const LISTINGS_QUERY_KEY = ["listings"];
export const LISTINGS_LIST_QUERY_KEY = [...LISTINGS_QUERY_KEY, "list"];

export function listingQueryKey(listingId: string) {
	return [...LISTINGS_QUERY_KEY, listingId];
}

/**
 * Everything a listings list is loaded by: its order and, optionally, a search term, place and
 * category, or a user whose listings are shown (on the profile).
 */
export type ListingsQuery = {
	sort: SortOption;
	term?: string;
	place?: string;
	category?: string;
	userId?: string;
};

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

export function fetchUserListings(
	userId: string,
	page: number,
	{ sort }: ListingsQuery,
	signal: AbortSignal,
) {
	const params = new URLSearchParams({ sort, page: String(page) });
	return get<PaginatedListingsResponse>(`/users/${userId}/listings?${params.toString()}`, signal);
}

export function fetchListing(id: string, signal: AbortSignal) {
	return get<ListingResponse>(`/listings/${id}`, signal);
}

export function createListing(values: ListingFormValues) {
	return post<ListingResponse>("/listings", toNewListing(values, values.endDate));
}

export function updateListing({
	id,
	values,
	originalEndDate,
}: {
	id: string;
	values: ListingFormValues;
	originalEndDate: string;
}) {
	// Only sent when changed, so a past end date can stay (like on the web)
	const endDate = values.endDate === originalEndDate ? undefined : values.endDate;
	return patch<ListingResponse>(`/listings/${id}`, toNewListing(values, endDate));
}

// The backend answers with the listing without place, category and tags, so the answer isn't used
export function updateListingStatus({ id, status }: { id: string; status: ListingStatus }) {
	return patchWithoutResponse(`/listings/${id}/status`, { status });
}

export function deleteListing(id: string) {
	return del(`/listings/${id}`);
}

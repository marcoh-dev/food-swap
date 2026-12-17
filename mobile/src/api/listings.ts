import { toNewListing } from "@food-swap/shared/listing-payload";
import type { ListingFormValues } from "@food-swap/shared/schemas/listing";
import type {
	ListingImage,
	ListingResponse,
	ListingStatus,
	PaginatedListingsResponse,
	SortOption,
} from "@food-swap/shared/types";
import { File } from "expo-file-system";

import {
	del,
	get,
	patch,
	patchWithoutResponse,
	post,
	postFormData,
	putWithoutResponse,
} from "@/api/request";

export const LISTINGS_QUERY_KEY = ["listings"];
export const LISTINGS_LIST_QUERY_KEY = [...LISTINGS_QUERY_KEY, "list"];

// Under the list key, so creating, editing or deleting a listing also refreshes the map
export const LISTINGS_MAP_QUERY_KEY = [...LISTINGS_LIST_QUERY_KEY, "map"];

export function listingQueryKey(listingId: string) {
	return [...LISTINGS_QUERY_KEY, listingId];
}

/**
 * Everything a listings list is loaded by: its order and, optionally, a search term, place,
 * radius around the place (in km) and category, a user whose listings are shown (on the profile),
 * or the user's Favoriten.
 */
export type ListingsQuery = {
	sort: SortOption;
	term?: string;
	place?: string;
	radius?: number;
	category?: string;
	userId?: string;
	favorites?: boolean;
};

export function fetchListings(
	page: number,
	{ sort, term, place, radius, category }: ListingsQuery,
	signal: AbortSignal,
) {
	const params = new URLSearchParams({ sort, page: String(page) });
	if (term) params.set("term", term);
	// The place's slug (e.g. "20095-hamburg"); the backend filters by it
	if (place) params.set("place", place);
	if (place && radius) params.set("radius", String(radius));
	// The category's slug (e.g. "gemuese"); the backend filters by it
	if (category) params.set("category", category);
	return get<PaginatedListingsResponse>(`/listings?${params.toString()}`, signal);
}

/** The most listings the backend returns per page. */
const MAX_PAGE_SIZE = 100;

/** Every listing of the offers list, for the map: loads all pages, 100 at a time. */
export async function fetchAllListings(signal: AbortSignal) {
	const listings: ListingResponse[] = [];
	let page = 1;
	let totalPages = 1;
	do {
		const params = new URLSearchParams({
			sort: "newest",
			page: String(page),
			limit: String(MAX_PAGE_SIZE),
		});
		const response = await get<PaginatedListingsResponse>(
			`/listings?${params.toString()}`,
			signal,
		);
		listings.push(...response.data);
		totalPages = response.meta.totalPages;
		page++;
	} while (page <= totalPages);
	return listings;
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

export function deleteListingPhoto(listingId: string, imageId: string) {
	return del(`/listings/${listingId}/images/${imageId}`);
}

/** Saves the photo order; `imageIds` must hold all of the listing's photos, the cover first. */
export function reorderListingPhotos(listingId: string, imageIds: string[]) {
	return putWithoutResponse(`/listings/${listingId}/images/order`, { imageIds });
}

/** Uploads one photo (a local JPEG, see `compressPhoto`) to a listing; the backend adds it last. */
export function uploadListingPhoto(listingId: string, uri: string) {
	const body = new FormData();
	// The app's fetch (expo/fetch since Expo 58) only sends files as a File, not React Native's { uri, name, type }
	body.append("image", new File(uri));
	return postFormData<ListingImage>(`/listings/${listingId}/images`, body);
}

import { t } from "@food-swap/shared/i18n";
import type {
	ListingImage,
	ListingResponse,
	ListingStatus,
	NewListing,
	PaginatedListingsResponse,
	SortOption,
} from "@food-swap/shared/types";

import { env } from "@/env";
import type { GetListingsOptions } from "@/lib/types/listing.types";

import { fetchAPI } from "./fetchAPI";

export async function getListings({
	page = 1,
	sort = "newest",
	term,
	place,
	radius,
	category,
	tags,
}: GetListingsOptions): Promise<PaginatedListingsResponse> {
	const query = new URLSearchParams();
	query.set("page", String(page));
	query.set("sort", sort);

	if (term) query.set("term", term);
	if (place) query.set("place", place);
	if (place && radius) query.set("radius", String(radius));
	if (category) query.set("category", category);
	if (tags) query.set("tags", tags);

	const response = await fetchAPI(
		env.NEXT_PUBLIC_FOODSWAP_API_URL + `/listings?${query.toString()}`,
	);
	if (!response.ok) throw new Error(t("listings.loadError"));

	const listingsData = await response.json();
	return listingsData;
}

export async function getUserListings({
	userId,
	page = 1,
	sort = "newest",
}: {
	userId: string;
	page?: number;
	sort?: SortOption;
}): Promise<PaginatedListingsResponse | undefined> {
	const response = await fetchAPI(
		env.NEXT_PUBLIC_FOODSWAP_API_URL + `/users/${userId}/listings?page=${page}&sort=${sort}`,
	);
	if (response.status === 404) {
		return undefined;
	}

	if (!response.ok) {
		throw new Error(`Failed to fetch user listings: ${response.status}`);
	}
	const listingsData = await response.json();

	return listingsData;
}

export async function createListing(data: NewListing): Promise<ListingResponse> {
	const response = await fetchAPI(env.NEXT_PUBLIC_FOODSWAP_API_URL + "/listings", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify(data),
	});

	if (!response.ok) {
		const body = await response.text();
		throw new Error(`createListing failed: ${response.status} ${body}`);
	}
	return response.json();
}

export async function getListingById(id: string): Promise<ListingResponse | undefined> {
	const response = await fetchAPI(env.NEXT_PUBLIC_FOODSWAP_API_URL + `/listings/${id}`);

	// 404: no such listing, 400: malformed ID; both show the not-found page
	if (response.status === 404 || response.status === 400) return undefined;
	if (!response.ok) throw new Error(t("listings.detail.loadError"));

	return response.json();
}

export async function updateListing(id: string, data: NewListing): Promise<ListingResponse> {
	const response = await fetchAPI(env.NEXT_PUBLIC_FOODSWAP_API_URL + `/listings/${id}`, {
		method: "PATCH",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify(data),
	});

	if (!response.ok) {
		const body = await response.text();
		throw new Error(`updateListing failed: ${response.status} ${body}`);
	}
	return response.json();
}

export async function deleteListing(id: string): Promise<void> {
	const response = await fetchAPI(env.NEXT_PUBLIC_FOODSWAP_API_URL + `/listings/${id}`, {
		method: "DELETE",
	});
	if (!response.ok) {
		throw new Error(`deleteListing failed: ${response.status}`);
	}
}

export async function updateListingStatus(
	id: string,
	status: ListingStatus,
): Promise<ListingResponse> {
	const response = await fetchAPI(env.NEXT_PUBLIC_FOODSWAP_API_URL + `/listings/${id}/status`, {
		method: "PATCH",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ status }),
	});

	if (!response.ok) {
		const body = await response.text();
		throw new Error(`updateListingStatus failed: ${response.status} ${body}`);
	}
	return response.json();
}

/** Uploads one photo (`formData` field "image") to a listing; the backend adds it last. */
export async function uploadListingPhoto(
	listingId: string,
	formData: FormData,
): Promise<ListingImage> {
	const response = await fetchAPI(
		env.NEXT_PUBLIC_FOODSWAP_API_URL + `/listings/${listingId}/images`,
		{ method: "POST", body: formData },
	);
	if (!response.ok) {
		const body = await response.text();
		throw new Error(`uploadListingPhoto failed: ${response.status} ${body}`);
	}
	return response.json();
}

export async function deleteListingPhoto(listingId: string, imageId: string): Promise<void> {
	const response = await fetchAPI(
		env.NEXT_PUBLIC_FOODSWAP_API_URL + `/listings/${listingId}/images/${imageId}`,
		{ method: "DELETE" },
	);
	if (!response.ok) {
		throw new Error(`deleteListingPhoto failed: ${response.status}`);
	}
}

/** Saves the photos' order: all of the listing's image IDs, the first is the cover. */
export async function reorderListingPhotos(listingId: string, imageIds: string[]): Promise<void> {
	const response = await fetchAPI(
		env.NEXT_PUBLIC_FOODSWAP_API_URL + `/listings/${listingId}/images/order`,
		{
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ imageIds }),
		},
	);
	if (!response.ok) {
		const body = await response.text();
		throw new Error(`reorderListingPhotos failed: ${response.status} ${body}`);
	}
}

import type { ListingResponse } from "@food-swap/shared/types";
import { useQuery } from "@tanstack/react-query";

import { fetchAllListings, LISTINGS_MAP_QUERY_KEY } from "@/api/listings";
import { coordsForPostalCode } from "@/lib/plzCoords";

/** One tomato on the map: all listings with the same postal code. */
export type MapMarker = {
	postalCode: string;
	lat: number;
	lng: number;
	listings: ListingResponse[];
};

/** Groups listings by postal code; listings without known coordinates are left out. */
export function toMapMarkers(listings: ListingResponse[]): MapMarker[] {
	const markers = new Map<string, MapMarker>();
	// A listing added while the pages load can appear on two pages; it's only shown once
	const seen = new Set<string>();

	for (const listing of listings) {
		if (seen.has(listing.id)) continue;
		seen.add(listing.id);

		const { postalCode } = listing.place;
		const coords = coordsForPostalCode(postalCode);
		if (!postalCode || !coords) continue;

		const marker = markers.get(postalCode);
		if (marker) {
			marker.listings.push(listing);
		} else {
			const [lat, lng] = coords;
			markers.set(postalCode, { postalCode, lat, lng, listings: [listing] });
		}
	}
	return [...markers.values()];
}

/** All listings of the offers list as map markers, one per postal code. */
export function useMapListings() {
	return useQuery({
		queryKey: LISTINGS_MAP_QUERY_KEY,
		queryFn: ({ signal }) => fetchAllListings(signal),
		select: toMapMarkers,
	});
}

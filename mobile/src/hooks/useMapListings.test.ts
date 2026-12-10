import { describe, expect, it } from "@jest/globals";

import { toMapMarkers } from "@/hooks/useMapListings";
import { createTestListing } from "@/test/fixtures";

function listingIn(id: string, postalCode: string | null) {
	const { place } = createTestListing();
	return createTestListing({ id, place: { ...place, postalCode } });
}

describe("toMapMarkers", () => {
	it("puts listings with the same postal code on one marker", () => {
		const markers = toMapMarkers([listingIn("a", "50667"), listingIn("b", "50667")]);

		expect(markers).toHaveLength(1);
		expect(markers[0]).toMatchObject({ postalCode: "50667", lat: 50.939, lng: 6.955 });
		expect(markers[0]?.listings.map((listing) => listing.id)).toEqual(["a", "b"]);
	});

	it("gives each postal code its own marker", () => {
		const markers = toMapMarkers([listingIn("a", "50667"), listingIn("b", "20095")]);

		expect(markers.map((marker) => marker.postalCode)).toEqual(["50667", "20095"]);
	});

	it("leaves out listings without a known postal code", () => {
		expect(toMapMarkers([listingIn("a", "00000"), listingIn("b", null)])).toEqual([]);
	});

	it("shows a listing loaded twice only once", () => {
		const markers = toMapMarkers([listingIn("a", "50667"), listingIn("a", "50667")]);

		expect(markers[0]?.listings).toHaveLength(1);
	});
});

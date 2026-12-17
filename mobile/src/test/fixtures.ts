import type { ListingFormValues } from "@food-swap/shared/schemas/listing";
import type { ListingResponse } from "@food-swap/shared/types";

/** A listing as the backend returns it; pass only the fields a test is about. */
export function createTestListing(overrides: Partial<ListingResponse> = {}): ListingResponse {
	return {
		id: "listing-1",
		title: "Tomaten",
		description: "3 Tomaten von meiner Ernte",
		images: [],
		place: {
			id: "place-1",
			countryCode: "DE",
			postalCode: "22301",
			name: "Hamburg",
			slug: "22301-hamburg",
			city: "Hamburg",
			county: "Hamburg",
			state: "Hamburg",
		},
		type: "giveaway",
		status: "active",
		owner: {
			id: "user-owner",
			username: "anna",
			name: "Anna",
			createdAt: "2026-01-01T00:00:00Z",
		},
		category: { id: "category-1", slug: "gemuese", name: "Gemüse" },
		tags: [{ id: "tag-1", slug: "bio", name: "Bio" }],
		favoriteCount: 0,
		createdAt: "2026-11-20T10:00:00Z",
		updatedAt: "2026-11-20T10:00:00Z",
		endDate: "2026-12-31T22:59:00Z",
		...overrides,
	};
}

/** The edit form's values for the listing above. */
export function createTestFormValues(
	overrides: Partial<ListingFormValues> = {},
): ListingFormValues {
	return {
		title: "Tomaten",
		description: "3 Tomaten von meiner Ernte",
		placeId: "place-1",
		categoryId: "category-1",
		type: "giveaway",
		tagIds: ["tag-1"],
		endDate: "2026-12-31",
		...overrides,
	};
}

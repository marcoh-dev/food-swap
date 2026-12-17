import type { NewListing } from "@food-swap/shared/types";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { File } from "expo-file-system";

import {
	fetchAllListings,
	fetchListings,
	fetchUserListings,
	updateListing,
	updateListingStatus,
	uploadListingPhoto,
} from "@/api/listings";
import { get, patch, patchWithoutResponse, postFormData } from "@/api/request";
import { createTestFormValues, createTestListing } from "@/test/fixtures";

// The real File needs native code; the stub is a Blob, so Jest's FormData keeps it as a file
jest.mock("expo-file-system", () => ({
	File: jest.fn(function () {
		return new Blob(["photo"], { type: "image/jpeg" });
	}),
}));
jest.mock("@/api/request", () => ({
	...jest.requireActual<object>("@/api/request"),
	get: jest.fn(),
	patch: jest.fn(),
	patchWithoutResponse: jest.fn(),
	postFormData: jest.fn(),
}));

/** The body of the last PATCH request. */
function sentBody() {
	return jest.mocked(patch).mock.calls.at(-1)?.[1] as NewListing;
}

beforeEach(() => {
	jest.clearAllMocks();
	jest.mocked(patch).mockResolvedValue(createTestListing());
});

describe("updateListing", () => {
	it("doesn't send an unchanged end date, so a past one can stay", async () => {
		await updateListing({
			id: "listing-1",
			values: createTestFormValues({ endDate: "2026-11-20" }),
			originalEndDate: "2026-11-20",
		});

		expect(patch).toHaveBeenCalledWith("/listings/listing-1", expect.anything());
		expect(sentBody().endDate).toBeUndefined();
	});

	it("sends a changed end date", async () => {
		await updateListing({
			id: "listing-1",
			values: createTestFormValues({ endDate: "2027-01-15" }),
			originalEndDate: "2026-12-31",
		});

		expect(sentBody().endDate).toBe("2027-01-15");
	});

	it("sends the other fields of the form", async () => {
		await updateListing({
			id: "listing-1",
			values: createTestFormValues({ title: "Rote Tomaten", tagIds: [] }),
			originalEndDate: "2026-12-31",
		});

		expect(sentBody()).toMatchObject({
			title: "Rote Tomaten",
			placeId: "place-1",
			categoryId: "category-1",
			tagIds: [],
		});
	});
});

describe("updateListingStatus", () => {
	it("sends only the status", async () => {
		await updateListingStatus({ id: "listing-1", status: "reserved" });

		expect(patchWithoutResponse).toHaveBeenCalledWith("/listings/listing-1/status", {
			status: "reserved",
		});
	});
});

describe("fetchListings", () => {
	it("sends the radius together with the place", async () => {
		const signal = new AbortController().signal;
		await fetchListings(1, { sort: "newest", place: "20095-hamburg", radius: 20 }, signal);

		expect(get).toHaveBeenCalledWith(
			"/listings?sort=newest&page=1&place=20095-hamburg&radius=20",
			signal,
		);
	});

	it("doesn't send a radius without a place", async () => {
		const signal = new AbortController().signal;
		await fetchListings(1, { sort: "newest", radius: 20 }, signal);

		expect(get).toHaveBeenCalledWith("/listings?sort=newest&page=1", signal);
	});
});

describe("fetchUserListings", () => {
	it("loads the user's listings with the sort and page", async () => {
		const signal = new AbortController().signal;
		await fetchUserListings("user-1", 2, { sort: "endingSoon" }, signal);

		expect(get).toHaveBeenCalledWith("/users/user-1/listings?sort=endingSoon&page=2", signal);
	});

	it("doesn't send a search term, place or category, which the endpoint doesn't know", async () => {
		const signal = new AbortController().signal;
		await fetchUserListings(
			"user-1",
			1,
			{ sort: "newest", term: "Tomaten", place: "20095-hamburg", category: "gemuese" },
			signal,
		);

		expect(get).toHaveBeenCalledWith("/users/user-1/listings?sort=newest&page=1", signal);
	});
});

describe("fetchAllListings", () => {
	it("loads every page, 100 listings at a time", async () => {
		const meta = { limit: 100, total: 2, totalPages: 2 };
		jest.mocked(get)
			.mockResolvedValueOnce({
				data: [createTestListing({ id: "a" })],
				meta: { ...meta, page: 1 },
			})
			.mockResolvedValueOnce({
				data: [createTestListing({ id: "b" })],
				meta: { ...meta, page: 2 },
			});
		const signal = new AbortController().signal;

		const listings = await fetchAllListings(signal);

		expect(get).toHaveBeenCalledTimes(2);
		expect(get).toHaveBeenNthCalledWith(1, "/listings?sort=newest&page=1&limit=100", signal);
		expect(get).toHaveBeenNthCalledWith(2, "/listings?sort=newest&page=2&limit=100", signal);
		expect(listings.map((listing) => listing.id)).toEqual(["a", "b"]);
	});

	it("loads one page when there are no listings", async () => {
		jest.mocked(get).mockResolvedValueOnce({
			data: [],
			meta: { page: 1, limit: 100, total: 0, totalPages: 0 },
		});

		const listings = await fetchAllListings(new AbortController().signal);

		expect(get).toHaveBeenCalledTimes(1);
		expect(listings).toEqual([]);
	});
});

describe("uploadListingPhoto", () => {
	it("sends the photo as a file in the field the backend reads", async () => {
		const append = jest.spyOn(FormData.prototype, "append");

		await uploadListingPhoto("listing-1", "file:///photo.jpg");

		expect(postFormData).toHaveBeenCalledWith(
			"/listings/listing-1/images",
			expect.any(FormData),
		);
		expect(File).toHaveBeenCalledWith("file:///photo.jpg");
		expect(append.mock.calls).toEqual([["image", jest.mocked(File).mock.results[0]?.value]]);
	});
});

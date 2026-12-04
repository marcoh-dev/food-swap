import type { NewListing } from "@food-swap/shared/types";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";

import { updateListing, updateListingStatus } from "@/api/listings";
import { patch, patchWithoutResponse } from "@/api/request";
import { createTestFormValues, createTestListing } from "@/test/fixtures";

jest.mock("@/api/request", () => ({
	...jest.requireActual<object>("@/api/request"),
	patch: jest.fn(),
	patchWithoutResponse: jest.fn(),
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

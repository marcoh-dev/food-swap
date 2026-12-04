import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { createListing, uploadListingPhoto } from "@/api/listings";
import { useCreateListing } from "@/hooks/useCreateListing";
import { deletePhoto } from "@/lib/photos";
import { showToast } from "@/lib/toast";
import { createTestFormValues, createTestListing } from "@/test/fixtures";

jest.mock("@/api/listings", () => ({
	...jest.requireActual<object>("@/api/listings"),
	createListing: jest.fn(),
	uploadListingPhoto: jest.fn(),
}));
jest.mock("@/lib/photos", () => ({ deletePhoto: jest.fn() }));
jest.mock("@/lib/pushNotifications", () => ({ askForPushPermission: jest.fn() }));
// Toasts need native code, which tests don't have
jest.mock("@/lib/toast", () => ({ showToast: jest.fn() }));

const LISTING = createTestListing({ id: "listing-1" });

function wrapper({ children }: { children: ReactNode }) {
	// No cleanup timers (gcTime), so Jest can exit after the tests
	const queryClient = new QueryClient({
		defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } },
	});
	return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

/** Creates a listing with these photos and returns what the mutation resolved with. */
async function create(photos: string[]) {
	const { result } = await renderHook(useCreateListing, { wrapper });
	return act(() => result.current.mutateAsync({ values: createTestFormValues(), photos }));
}

beforeEach(() => {
	jest.clearAllMocks();
	jest.mocked(createListing).mockResolvedValue(LISTING);
	jest.mocked(uploadListingPhoto).mockResolvedValue({ id: "image-1", url: "/images/image-1" });
});

describe("useCreateListing", () => {
	it("uploads the photos to the new listing in their order", async () => {
		await create(["a", "b", "c"]);

		expect(jest.mocked(uploadListingPhoto).mock.calls).toEqual([
			["listing-1", "a"],
			["listing-1", "b"],
			["listing-1", "c"],
		]);
		expect(showToast).toHaveBeenCalledWith("listing-created");
		expect(showToast).not.toHaveBeenCalledWith("listing-photo-error");
	});

	it("keeps the listing and uploads the rest when a photo fails", async () => {
		jest.mocked(uploadListingPhoto).mockRejectedValueOnce(new Error("offline"));

		const { listing, failedPhotos } = await create(["a", "b"]);

		expect(listing).toBe(LISTING);
		expect(failedPhotos).toBe(1);
		expect(uploadListingPhoto).toHaveBeenCalledTimes(2);
		// Both toasts show, stacked
		expect(showToast).toHaveBeenCalledWith("listing-created");
		expect(showToast).toHaveBeenCalledWith("listing-photo-error");
		// Deleted either way, since the listing can't get the photo later
		expect(jest.mocked(deletePhoto).mock.calls).toEqual([["a"], ["b"]]);
	});

	it("sends no upload for a listing without photos", async () => {
		await create([]);

		expect(createListing).toHaveBeenCalled();
		expect(uploadListingPhoto).not.toHaveBeenCalled();
	});
});

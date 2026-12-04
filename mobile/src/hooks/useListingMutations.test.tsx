import type { ListingResponse } from "@food-swap/shared/types";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";

import {
	deleteListing,
	fetchListing,
	listingQueryKey,
	LISTINGS_LIST_QUERY_KEY,
	updateListing,
	updateListingStatus,
} from "@/api/listings";
import { useDeleteListing } from "@/hooks/useDeleteListing";
import { useListing } from "@/hooks/useListing";
import { useUpdateListing } from "@/hooks/useUpdateListing";
import { useUpdateListingStatus } from "@/hooks/useUpdateListingStatus";
import { createTestFormValues, createTestListing } from "@/test/fixtures";

jest.mock("@/api/listings", () => ({
	...jest.requireActual<object>("@/api/listings"),
	deleteListing: jest.fn(),
	fetchListing: jest.fn(),
	updateListing: jest.fn(),
	updateListingStatus: jest.fn(),
}));
// Toasts need native code, which tests don't have
jest.mock("@/lib/toast", () => ({ showToast: jest.fn() }));

const LIST_KEY = [...LISTINGS_LIST_QUERY_KEY, { sort: "newest" }];

let queryClient: QueryClient;

function wrapper({ children }: { children: ReactNode }) {
	return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

const cachedListing = (id = "listing-1") =>
	queryClient.getQueryData<ListingResponse>(listingQueryKey(id));
const isInvalidated = (queryKey: unknown[]) => queryClient.getQueryState(queryKey)?.isInvalidated;

beforeEach(() => {
	jest.clearAllMocks();
	// No cleanup timers (gcTime), so Jest can exit after the tests
	queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: false, gcTime: Infinity },
			mutations: { gcTime: Infinity },
		},
	});
	// An offers list, to see whether the lists are reloaded
	queryClient.setQueryData(LIST_KEY, { pages: [], pageParams: [] });
});

describe("useUpdateListing", () => {
	it("shows the saved listing on the detail page and reloads the lists", async () => {
		queryClient.setQueryData(listingQueryKey("listing-1"), createTestListing());
		const saved = createTestListing({ title: "Rote Tomaten" });
		jest.mocked(updateListing).mockResolvedValue(saved);

		const { result } = await renderHook(() => useUpdateListing(), { wrapper });
		await act(() =>
			result.current.mutateAsync({
				id: "listing-1",
				values: createTestFormValues({ title: "Rote Tomaten" }),
				originalEndDate: "2026-12-31",
			}),
		);

		expect(cachedListing()).toEqual(saved);
		expect(isInvalidated(LIST_KEY)).toBe(true);
	});
});

describe("useUpdateListingStatus", () => {
	it("changes only the status, because the backend answers without place, category and tags", async () => {
		const listing = createTestListing();
		queryClient.setQueryData(listingQueryKey("listing-1"), listing);
		jest.mocked(updateListingStatus).mockResolvedValue(undefined);

		const { result } = await renderHook(() => useUpdateListingStatus(), { wrapper });
		await act(() => result.current.mutateAsync({ id: "listing-1", status: "reserved" }));

		expect(cachedListing()).toEqual({ ...listing, status: "reserved" });
		expect(isInvalidated(LIST_KEY)).toBe(true);
	});

	it("doesn't add a half listing when it isn't cached", async () => {
		jest.mocked(updateListingStatus).mockResolvedValue(undefined);

		const { result } = await renderHook(() => useUpdateListingStatus(), { wrapper });
		await act(() => result.current.mutateAsync({ id: "listing-1", status: "reserved" }));

		expect(cachedListing()).toBeUndefined();
	});

	it("keeps the cache when the change fails", async () => {
		const listing = createTestListing();
		queryClient.setQueryData(listingQueryKey("listing-1"), listing);
		jest.mocked(updateListingStatus).mockRejectedValue(new Error("Server error"));

		const { result } = await renderHook(() => useUpdateListingStatus(), { wrapper });
		await act(async () => {
			await expect(
				result.current.mutateAsync({ id: "listing-1", status: "reserved" }),
			).rejects.toThrow();
		});

		expect(cachedListing()).toEqual(listing);
		expect(isInvalidated(LIST_KEY)).toBe(false);
	});
});

describe("useDeleteListing", () => {
	it("doesn't load the deleted listing again, but reloads the lists", async () => {
		jest.mocked(fetchListing).mockResolvedValue(createTestListing());
		jest.mocked(deleteListing).mockResolvedValue(undefined);

		// The detail page is open while deleting: it observes the listing
		const { result } = await renderHook(
			() => ({ detail: useListing("listing-1"), remove: useDeleteListing() }),
			{ wrapper },
		);
		await waitFor(() => expect(result.current.detail.isSuccess).toBe(true));
		expect(fetchListing).toHaveBeenCalledTimes(1);

		await act(() => result.current.remove.mutateAsync("listing-1"));

		expect(isInvalidated(listingQueryKey("listing-1"))).toBe(true);
		// A refetch would get a 404 while the screen closes
		expect(fetchListing).toHaveBeenCalledTimes(1);
		expect(isInvalidated(LIST_KEY)).toBe(true);
	});

	it("leaves other listings alone", async () => {
		queryClient.setQueryData(
			listingQueryKey("listing-2"),
			createTestListing({ id: "listing-2" }),
		);
		jest.mocked(deleteListing).mockResolvedValue(undefined);

		const { result } = await renderHook(() => useDeleteListing(), { wrapper });
		await act(() => result.current.mutateAsync("listing-1"));

		expect(isInvalidated(listingQueryKey("listing-2"))).toBe(false);
	});
});

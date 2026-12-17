import type { ListingResponse, PaginatedListingsResponse } from "@food-swap/shared/types";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { type InfiniteData, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";

import {
	addFavorite,
	FAVORITE_IDS_QUERY_KEY,
	FAVORITES_LIST_QUERY_KEY,
	fetchFavoriteIds,
	removeFavorite,
} from "@/api/favorites";
import { listingQueryKey, LISTINGS_LIST_QUERY_KEY, LISTINGS_MAP_QUERY_KEY } from "@/api/listings";
import { useAuth } from "@/components/AuthProvider";
import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { useToggleFavorite } from "@/hooks/useToggleFavorite";
import { showToast } from "@/lib/toast";
import { createTestListing } from "@/test/fixtures";

jest.mock("@/api/favorites", () => ({
	...jest.requireActual<object>("@/api/favorites"),
	addFavorite: jest.fn(),
	fetchFavoriteIds: jest.fn(),
	removeFavorite: jest.fn(),
}));
jest.mock("@/components/AuthProvider", () => ({ useAuth: jest.fn() }));
// Toasts need native code, which tests don't have
jest.mock("@/lib/toast", () => ({ showToast: jest.fn() }));

const FAVORITES_KEY = [...FAVORITES_LIST_QUERY_KEY, { sort: "newest" }];

let queryClient: QueryClient;

function wrapper({ children }: { children: ReactNode }) {
	return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

const cachedIds = () => queryClient.getQueryData<string[]>(FAVORITE_IDS_QUERY_KEY);

async function toggle(listingId: string, isFavorite: boolean) {
	const { result } = await renderHook(() => useToggleFavorite(), { wrapper });
	await act(async () => {
		await result.current.mutateAsync({ listingId, isFavorite }).catch(() => {});
	});
}

beforeEach(() => {
	jest.clearAllMocks();
	// No cleanup timers (gcTime), so Jest can exit after the tests
	queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: false, gcTime: Infinity },
			mutations: { gcTime: Infinity },
		},
	});
	queryClient.setQueryData(FAVORITE_IDS_QUERY_KEY, ["listing-1"]);
	// A Favoriten list, to see whether it's reloaded
	queryClient.setQueryData(FAVORITES_KEY, { pages: [], pageParams: [] });
});

describe("useToggleFavorite", () => {
	it("adds a listing and reloads the Favoriten", async () => {
		jest.mocked(addFavorite).mockResolvedValue();

		await toggle("listing-2", false);

		expect(addFavorite).toHaveBeenCalledWith("listing-2");
		expect(cachedIds()).toEqual(["listing-1", "listing-2"]);
		expect(queryClient.getQueryState(FAVORITES_KEY)?.isInvalidated).toBe(true);
	});

	it("removes a listing", async () => {
		jest.mocked(removeFavorite).mockResolvedValue();

		await toggle("listing-1", true);

		expect(removeFavorite).toHaveBeenCalledWith("listing-1");
		expect(cachedIds()).toEqual([]);
	});

	it("changes the tomato before the answer arrives", async () => {
		// Answers only at the end of the test, so the change before the answer is seen
		let answer = () => {};
		jest.mocked(addFavorite).mockReturnValue(
			new Promise<void>((resolve) => {
				answer = resolve;
			}),
		);
		const { result } = await renderHook(() => useToggleFavorite(), { wrapper });

		await act(async () => {
			result.current.mutate({ listingId: "listing-2", isFavorite: false });
		});

		await waitFor(() => expect(cachedIds()).toEqual(["listing-1", "listing-2"]));
		await act(async () => answer());
	});

	it("changes back and shows a toast when adding fails", async () => {
		jest.mocked(addFavorite).mockRejectedValue(new Error("offline"));

		await toggle("listing-2", false);

		expect(cachedIds()).toEqual(["listing-1"]);
		expect(showToast).toHaveBeenCalledWith("favorite-add-error");
	});

	it("changes back and shows a toast when removing fails", async () => {
		jest.mocked(removeFavorite).mockRejectedValue(new Error("offline"));

		await toggle("listing-1", true);

		expect(cachedIds()).toEqual(["listing-1"]);
		expect(showToast).toHaveBeenCalledWith("favorite-remove-error");
	});
});

describe("useToggleFavorite number of saves", () => {
	const listing = createTestListing({ id: "listing-2", favoriteCount: 3 });
	const other = createTestListing({ id: "listing-3", favoriteCount: 5 });
	const listKey = [...LISTINGS_LIST_QUERY_KEY, { sort: "newest" }];

	const cachedList = () =>
		queryClient.getQueryData<InfiniteData<PaginatedListingsResponse>>(listKey)?.pages[0]?.data;

	/** The number in the list and on the detail screen */
	const cachedCounts = () => {
		const detail = queryClient.getQueryData<ListingResponse>(listingQueryKey("listing-2"));
		return [cachedList()?.[0]?.favoriteCount, detail?.favoriteCount];
	};

	beforeEach(() => {
		queryClient.setQueryData(
			listKey,
			{ pages: [{ data: [listing, other] }], pageParams: [1] },
			{ updatedAt: 1000 },
		);
		queryClient.setQueryData(LISTINGS_MAP_QUERY_KEY, [listing]);
		queryClient.setQueryData(listingQueryKey("listing-2"), listing);
	});

	it("goes up in the list and on the detail screen", async () => {
		jest.mocked(addFavorite).mockResolvedValue();

		await toggle("listing-2", false);

		expect(cachedCounts()).toEqual([4, 4]);
		// The other listing stays the same object, so its card doesn't re-render
		expect(cachedList()?.[1]).toBe(other);
		// The list doesn't count as newly loaded
		expect(queryClient.getQueryState(listKey)?.dataUpdatedAt).toBe(1000);
	});

	it("goes down when removing", async () => {
		jest.mocked(removeFavorite).mockResolvedValue();

		await toggle("listing-2", true);

		expect(cachedCounts()).toEqual([2, 2]);
	});

	it("changes back when saving fails", async () => {
		jest.mocked(addFavorite).mockRejectedValue(new Error("offline"));

		await toggle("listing-2", false);

		expect(cachedCounts()).toEqual([3, 3]);
	});
});

describe("useFavoriteIds", () => {
	it("loads the IDs when logged in", async () => {
		queryClient.removeQueries({ queryKey: FAVORITE_IDS_QUERY_KEY });
		jest.mocked(useAuth).mockReturnValue({
			isLoggedIn: true,
			logIn: jest.fn(),
			logOut: jest.fn(),
		} as unknown as ReturnType<typeof useAuth>);
		jest.mocked(fetchFavoriteIds).mockResolvedValue(["listing-1", "listing-3"]);

		const { result } = await renderHook(() => useFavoriteIds(), { wrapper });

		await waitFor(() => expect(result.current).toEqual(new Set(["listing-1", "listing-3"])));
	});

	it("loads nothing while logged out", async () => {
		queryClient.removeQueries({ queryKey: FAVORITE_IDS_QUERY_KEY });
		jest.mocked(useAuth).mockReturnValue({
			isLoggedIn: false,
			logIn: jest.fn(),
			logOut: jest.fn(),
		} as unknown as ReturnType<typeof useAuth>);

		const { result } = await renderHook(() => useFavoriteIds(), { wrapper });

		expect(result.current).toBeUndefined();
		expect(fetchFavoriteIds).not.toHaveBeenCalled();
	});
});

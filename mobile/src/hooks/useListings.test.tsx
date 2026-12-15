import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { FAVORITES_LIST_QUERY_KEY, fetchFavorites } from "@/api/favorites";
import { fetchListings } from "@/api/listings";
import { useListings } from "@/hooks/useListings";
import { createTestListing } from "@/test/fixtures";

jest.mock("@/api/favorites", () => ({
	...jest.requireActual<object>("@/api/favorites"),
	fetchFavorites: jest.fn(),
}));
jest.mock("@/api/listings", () => ({
	...jest.requireActual<object>("@/api/listings"),
	fetchListings: jest.fn(),
}));

const PAGE = {
	data: [createTestListing()],
	meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
};

let queryClient: QueryClient;

function wrapper({ children }: { children: ReactNode }) {
	return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

beforeEach(() => {
	jest.clearAllMocks();
	// No cleanup timers (gcTime), so Jest can exit after the tests
	queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false, gcTime: Infinity } },
	});
	jest.mocked(fetchFavorites).mockResolvedValue(PAGE);
	jest.mocked(fetchListings).mockResolvedValue(PAGE);
});

describe("useListings", () => {
	it("loads the Favoriten under their own key", async () => {
		const query = { sort: "newest" as const, favorites: true };
		const { result } = await renderHook(() => useListings(query), { wrapper });

		await waitFor(() => expect(result.current.listings).toHaveLength(1));
		expect(fetchFavorites).toHaveBeenCalledWith(1, query, expect.anything());
		expect(fetchListings).not.toHaveBeenCalled();
		// So saving or removing a favourite reloads exactly this list
		expect(queryClient.getQueryData([...FAVORITES_LIST_QUERY_KEY, query])).toBeDefined();
	});

	it("loads the offers otherwise", async () => {
		const { result } = await renderHook(() => useListings({ sort: "newest" }), { wrapper });

		await waitFor(() => expect(result.current.listings).toHaveLength(1));
		expect(fetchListings).toHaveBeenCalled();
		expect(fetchFavorites).not.toHaveBeenCalled();
	});
});

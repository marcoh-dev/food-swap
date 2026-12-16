// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
	addFavoriteAction,
	getFavoriteIdsAction,
	removeFavoriteAction,
} from "@/app/favorites/actions";
import { showToast } from "@/components/shared/Toast";
import { FAVORITE_IDS_QUERY_KEY, useFavoriteIds, useToggleFavorite } from "@/lib/favoriteQueries";
import { useChatStore } from "@/store/chat.store";

vi.mock("@/app/favorites/actions", () => ({
	addFavoriteAction: vi.fn(),
	getFavoriteIdsAction: vi.fn(),
	removeFavoriteAction: vi.fn(),
}));
vi.mock("@/components/shared/Toast", () => ({ showToast: vi.fn() }));

let queryClient: QueryClient;

function wrapper({ children }: { children: ReactNode }) {
	return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

const cachedIds = () => queryClient.getQueryData<string[]>(FAVORITE_IDS_QUERY_KEY);

async function toggle(listingId: string, isFavorite: boolean) {
	const { result } = renderHook(() => useToggleFavorite(), { wrapper });
	await act(async () => {
		await result.current.mutateAsync({ listingId, isFavorite }).catch(() => {});
	});
}

beforeEach(() => {
	vi.clearAllMocks();
	queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	queryClient.setQueryData(FAVORITE_IDS_QUERY_KEY, ["listing-1"]);
});

describe("useToggleFavorite", () => {
	it("adds a listing", async () => {
		vi.mocked(addFavoriteAction).mockResolvedValue({ data: null });

		await toggle("listing-2", false);

		expect(addFavoriteAction).toHaveBeenCalledWith("listing-2");
		expect(cachedIds()).toEqual(["listing-1", "listing-2"]);
	});

	it("removes a listing", async () => {
		vi.mocked(removeFavoriteAction).mockResolvedValue({ data: null });

		await toggle("listing-1", true);

		expect(removeFavoriteAction).toHaveBeenCalledWith("listing-1");
		expect(cachedIds()).toEqual([]);
	});

	it("changes the tomato before the answer arrives", async () => {
		// Answers only at the end of the test, so the change before the answer is seen
		let answer = () => {};
		vi.mocked(addFavoriteAction).mockReturnValue(
			new Promise((resolve) => {
				answer = () => resolve({ data: null });
			}),
		);
		const { result } = renderHook(() => useToggleFavorite(), { wrapper });

		act(() => result.current.mutate({ listingId: "listing-2", isFavorite: false }));

		await waitFor(() => expect(cachedIds()).toEqual(["listing-1", "listing-2"]));
		await act(async () => answer());
	});

	it("changes back and shows a toast when adding fails", async () => {
		vi.mocked(addFavoriteAction).mockResolvedValue({ error: "failed" });

		await toggle("listing-2", false);

		expect(cachedIds()).toEqual(["listing-1"]);
		expect(showToast).toHaveBeenCalledWith("favorite-add-error");
	});

	it("changes back and shows a toast when removing fails", async () => {
		vi.mocked(removeFavoriteAction).mockResolvedValue({ error: "failed" });

		await toggle("listing-1", true);

		expect(cachedIds()).toEqual(["listing-1"]);
		expect(showToast).toHaveBeenCalledWith("favorite-remove-error");
	});
});

describe("useFavoriteIds", () => {
	beforeEach(() => queryClient.removeQueries({ queryKey: FAVORITE_IDS_QUERY_KEY }));

	it("loads the IDs when logged in", async () => {
		useChatStore.setState({ userId: "user-1" });
		vi.mocked(getFavoriteIdsAction).mockResolvedValue({ data: ["listing-1", "listing-3"] });

		const { result } = renderHook(() => useFavoriteIds(), { wrapper });

		await waitFor(() => expect(result.current).toEqual(new Set(["listing-1", "listing-3"])));
	});

	it("loads nothing while logged out", () => {
		useChatStore.setState({ userId: null });

		const { result } = renderHook(() => useFavoriteIds(), { wrapper });

		expect(result.current).toBeUndefined();
		expect(getFavoriteIdsAction).not.toHaveBeenCalled();
	});
});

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
import { applyFavoriteChange, favoriteIdsQueryKey } from "@/lib/favoriteCache";
import { useFavoriteIds, useToggleFavorite } from "@/lib/favoriteQueries";
import { useChatStore } from "@/store/chat.store";

vi.mock("@/app/favorites/actions", () => ({
	addFavoriteAction: vi.fn(),
	getFavoriteIdsAction: vi.fn(),
	removeFavoriteAction: vi.fn(),
}));
vi.mock("@/components/shared/Toast", () => ({ showToast: vi.fn() }));
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

let queryClient: QueryClient;

function wrapper({ children }: { children: ReactNode }) {
	return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

const KEY = favoriteIdsQueryKey("user-1");

const cachedIds = () => queryClient.getQueryData<string[]>(KEY);

async function toggle(listingId: string, isFavorite: boolean) {
	const { result } = renderHook(() => useToggleFavorite(), { wrapper });
	await act(async () => {
		await result.current.mutateAsync({ listingId, isFavorite }).catch(() => {});
	});
}

beforeEach(() => {
	vi.clearAllMocks();
	queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	useChatStore.setState({ userId: "user-1" });
	queryClient.setQueryData(KEY, ["listing-1"]);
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

	it("loads the page again after saving, but not when it fails", async () => {
		vi.mocked(addFavoriteAction).mockResolvedValueOnce({ data: null });
		await toggle("listing-2", false);
		expect(refresh).toHaveBeenCalledTimes(1);

		vi.mocked(addFavoriteAction).mockResolvedValueOnce({ error: "failed" });
		await toggle("listing-3", false);
		expect(refresh).toHaveBeenCalledTimes(1);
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

	it("keeps the tomato when an earlier click's event arrives while saving", async () => {
		let answer = () => {};
		vi.mocked(removeFavoriteAction).mockReturnValue(
			new Promise((resolve) => {
				answer = () => resolve({ data: null });
			}),
		);
		const { result } = renderHook(() => useToggleFavorite(), { wrapper });
		act(() => result.current.mutate({ listingId: "listing-1", isFavorite: true }));
		await waitFor(() => expect(cachedIds()).toEqual([]));

		applyFavoriteChange(queryClient, "user-1", { listingId: "listing-1", isFavorite: true });
		expect(cachedIds()).toEqual([]);

		await act(async () => answer());
	});

	it("takes over a change from another device", () => {
		applyFavoriteChange(queryClient, "user-1", { listingId: "listing-2", isFavorite: true });
		expect(cachedIds()).toEqual(["listing-1", "listing-2"]);

		applyFavoriteChange(queryClient, "user-1", { listingId: "listing-1", isFavorite: false });
		expect(cachedIds()).toEqual(["listing-2"]);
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
	it("loads the IDs when logged in", async () => {
		queryClient.removeQueries({ queryKey: KEY });
		vi.mocked(getFavoriteIdsAction).mockResolvedValue({ data: ["listing-1", "listing-3"] });

		const { result } = renderHook(() => useFavoriteIds(), { wrapper });

		await waitFor(() => expect(result.current).toEqual(new Set(["listing-1", "listing-3"])));
	});

	it("shows no IDs after logging out", () => {
		useChatStore.setState({ userId: null });

		const { result } = renderHook(() => useFavoriteIds(), { wrapper });

		expect(result.current).toBeUndefined();
		expect(getFavoriteIdsAction).not.toHaveBeenCalled();
	});
});

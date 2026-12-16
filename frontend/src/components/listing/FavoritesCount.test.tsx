// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FavoritesCount } from "@/components/listing/FavoritesCount";
import { favoriteIdsQueryKey } from "@/lib/favoriteQueries";
import { useChatStore } from "@/store/chat.store";

vi.mock("@/app/favorites/actions", () => ({ getFavoriteIdsAction: vi.fn() }));

const KEY = favoriteIdsQueryKey("user-1");

let queryClient: QueryClient;

beforeEach(() => {
	// Saved IDs count as up to date, so the test's IDs aren't loaded again
	queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
	useChatStore.setState({ userId: "user-1" });
	queryClient.setQueryData(KEY, ["listing-1", "listing-2"]);
	render(
		<QueryClientProvider client={queryClient}>
			<FavoritesCount total={16} listingIds={["listing-1", "listing-2"]} />
		</QueryClientProvider>,
	);
});

describe("FavoritesCount", () => {
	it("shows the total", () => {
		expect(screen.getByText("16 Angebote")).toBeInTheDocument();
	});

	it("counts down as soon as a listing is removed", async () => {
		act(() => queryClient.setQueryData(KEY, ["listing-2"]));

		await waitFor(() => expect(screen.getByText("15 Angebote")).toBeInTheDocument());
	});
});

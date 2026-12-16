// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FavoriteListItem } from "@/components/listing/FavoriteListItem";
import { favoriteIdsQueryKey } from "@/lib/favoriteQueries";
import { useChatStore } from "@/store/chat.store";

vi.mock("@/app/favorites/actions", () => ({ getFavoriteIdsAction: vi.fn() }));

const KEY = favoriteIdsQueryKey("user-1");

let queryClient: QueryClient;

function renderItem() {
	render(
		<QueryClientProvider client={queryClient}>
			<ul>
				<FavoriteListItem listingId="listing-1">Kartoffeln</FavoriteListItem>
			</ul>
		</QueryClientProvider>,
	);
}

beforeEach(() => {
	// Saved IDs count as up to date, so the test's IDs aren't loaded again
	queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
	useChatStore.setState({ userId: "user-1" });
	queryClient.setQueryData(KEY, ["listing-1"]);
});

describe("FavoriteListItem", () => {
	it("shows a saved listing", () => {
		renderItem();

		expect(screen.getByRole("listitem")).toHaveTextContent("Kartoffeln");
	});

	it("disappears as soon as the listing is removed", async () => {
		renderItem();

		act(() => queryClient.setQueryData(KEY, []));

		await waitFor(() => expect(screen.queryByRole("listitem")).toBeNull());
	});
});

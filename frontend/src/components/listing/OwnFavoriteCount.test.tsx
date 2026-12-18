// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OwnFavoriteCount } from "@/components/listing/OwnFavoriteCount";
import { favoriteIdsQueryKey } from "@/lib/favoriteCache";
import { useChatStore } from "@/store/chat.store";

vi.mock("@/app/favorites/actions", () => ({
	getFavoriteIdsAction: vi.fn(() => new Promise(() => {})),
}));
// Collects the socket listeners, so the tests can send events
const listeners = vi.hoisted(() => new Map<string, (payload: unknown) => void>());
vi.mock("@/socket", () => ({
	socket: {
		on: (event: string, listener: (payload: unknown) => void) => listeners.set(event, listener),
		off: (event: string) => listeners.delete(event),
	},
}));

function renderCount({ ownerId = "user-1", count = 3, sentence = false } = {}) {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false, staleTime: Infinity } },
	});
	queryClient.setQueryData(favoriteIdsQueryKey("user-1"), []);
	return render(
		<QueryClientProvider client={queryClient}>
			<OwnFavoriteCount
				listingId="listing-1"
				ownerId={ownerId}
				count={count}
				sentence={sentence}
			/>
		</QueryClientProvider>,
	);
}

beforeEach(() => {
	useChatStore.setState({ userId: "user-1" });
});

describe("OwnFavoriteCount", () => {
	it("shows the number on own listings and tells it in full", () => {
		renderCount();

		expect(screen.getByText("3")).toBeInTheDocument();
		expect(screen.getByText("Von 3 Personen gemerkt")).toHaveClass("sr-only");
	});

	it("shows the whole sentence on the detail page", () => {
		renderCount({ sentence: true });

		expect(screen.getByText("Von 3 Personen gemerkt")).not.toHaveClass("sr-only");
	});

	it("shows nothing on other people's listings, while logged out and at 0", () => {
		expect(renderCount({ ownerId: "owner-1" }).container).toBeEmptyDOMElement();
		expect(renderCount({ count: 0 }).container).toBeEmptyDOMElement();

		useChatStore.setState({ userId: null });
		expect(renderCount().container).toBeEmptyDOMElement();
	});

	it("flashes only when the number goes up while it's shown", () => {
		renderCount();
		const itemClass = (count: string) => screen.getByText(count).parentElement?.className;
		const send = (favoriteCount: number) =>
			act(() =>
				listeners.get("favoriteCountChanged")?.({ listingId: "listing-1", favoriteCount }),
			);
		expect(itemClass("3")).not.toContain("favorite-flash");

		send(2);
		expect(itemClass("2")).not.toContain("favorite-flash");

		send(3);
		expect(itemClass("3")).toContain("favorite-flash");
	});

	it("shows the live number", () => {
		renderCount();

		act(() =>
			listeners.get("favoriteCountChanged")?.({ listingId: "listing-1", favoriteCount: 4 }),
		);

		expect(screen.getByText("4")).toBeInTheDocument();
	});
});

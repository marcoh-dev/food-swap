import type { CurrentUser, ListingResponse, SortOption } from "@food-swap/shared/types";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, userEvent } from "@testing-library/react-native";
import { router } from "expo-router";
import type { RefreshControlProps } from "react-native";

import { FAVORITE_IDS_QUERY_KEY } from "@/api/favorites";
import { useAuth } from "@/components/AuthProvider";
import { ListingsList } from "@/components/listings/ListingsList";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { useListings } from "@/hooks/useListings";
import { useToggleFavorite } from "@/hooks/useToggleFavorite";
import { createTestListing } from "@/test/fixtures";

// Only the parts the list uses: Reanimated's own mock doesn't load without the native worklets
jest.mock("react-native-reanimated", () => {
	const { View } = jest.requireActual<typeof import("react-native")>("react-native");
	return {
		__esModule: true,
		default: { View },
		useSharedValue: (value: number) => ({ get: () => value, set: () => {} }),
		useAnimatedStyle: (style: () => object) => style(),
		withTiming: (value: number) => value,
	};
});
jest.mock("expo-router", () => ({
	Link: ({ children }: { children: unknown }) => children,
	router: { push: jest.fn() },
	useNavigation: () => ({ addListener: () => () => {}, isFocused: () => true }),
}));
jest.mock("react-native-safe-area-context", () => ({
	useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
jest.mock("@/hooks/useListings", () => ({ useListings: jest.fn() }));
jest.mock("@/components/OfflineBanner", () => ({ OfflineBanner: () => null }));
jest.mock("@/components/listings/ListingOwnerActions", () => ({ ListingOwnerActions: () => null }));
jest.mock("@/components/AuthProvider", () => ({ useAuth: jest.fn() }));
jest.mock("@/hooks/useCurrentUser", () => ({ useCurrentUser: jest.fn() }));
jest.mock("@/hooks/useFavoriteIds", () => ({ useFavoriteIds: jest.fn() }));
jest.mock("@/hooks/useToggleFavorite", () => ({ useToggleFavorite: jest.fn() }));
// The native iOS menu doesn't show its options in tests: the real button, then each option
jest.mock("@/components/SortingMenu", () => {
	const { Pressable, Text, View } =
		jest.requireActual<typeof import("react-native")>("react-native");
	const { SORT_LABELS } = jest.requireActual<typeof import("@food-swap/shared/sorting")>(
		"@food-swap/shared/sorting",
	);
	const { SORT_OPTIONS, SortingMenuButton } = jest.requireActual<
		typeof import("@/components/SortingMenuButton")
	>("@/components/SortingMenuButton");
	return {
		SortingMenu: ({
			sort,
			labels = SORT_LABELS,
			options = SORT_OPTIONS,
			onSortChange,
		}: {
			sort: SortOption;
			labels?: Record<SortOption, string>;
			options?: SortOption[];
			onSortChange: (sort: SortOption) => void;
		}) => (
			<View>
				<SortingMenuButton sort={sort} labels={labels} />
				{options.map((option) => (
					<Pressable
						key={option}
						accessibilityRole="menuitem"
						onPress={() => onSortChange(option)}
					>
						<Text>{labels[option]}</Text>
					</Pressable>
				))}
			</View>
		),
	};
});

const otherUser: CurrentUser = { id: "user-other", username: "ole", name: "Ole" };
const toggleFavorite = jest.fn();
const fetchNextPage = jest.fn();

function setUp({ user, favoriteIds = [] }: { user: CurrentUser | null; favoriteIds?: string[] }) {
	jest.mocked(useAuth).mockReturnValue({
		isLoggedIn: user !== null,
		logIn: jest.fn(),
		logOut: jest.fn(),
	} as unknown as ReturnType<typeof useAuth>);
	jest.mocked(useCurrentUser).mockReturnValue({
		data: user ?? undefined,
	} as ReturnType<typeof useCurrentUser>);
	jest.mocked(useFavoriteIds).mockReturnValue(new Set(favoriteIds));
	jest.mocked(useToggleFavorite).mockReturnValue({
		mutate: toggleFavorite,
	} as unknown as ReturnType<typeof useToggleFavorite>);
}

beforeEach(() => {
	jest.clearAllMocks();
	setUp({ user: null });
});

// The fixture's offers end on 2026-12-31
const LOADED_AT = new Date("2026-12-11T12:00:00Z").getTime();

function mockListings(listings: ListingResponse[], { hasNextPage = false } = {}) {
	jest.mocked(useListings).mockReturnValue({
		data: { pages: [{ data: listings, meta: { total: listings.length } }] },
		dataUpdatedAt: LOADED_AT,
		isPending: false,
		isError: false,
		isFetching: false,
		reload: jest.fn(),
		listings,
		fetchNextPage,
		hasNextPage,
		isPlaceholderData: false,
		isFetchingNextPage: false,
		isFetchNextPageError: false,
	} as unknown as ReturnType<typeof useListings>);
}

async function renderList(
	listings: ListingResponse[],
	{ favorites = false, hasNextPage = false } = {},
) {
	mockListings(listings, { hasNextPage });
	const queryClient = new QueryClient();
	await render(
		<QueryClientProvider client={queryClient}>
			<ListingsList header={null} emptyText="Keine Angebote" favorites={favorites} />
		</QueryClientProvider>,
	);
	return queryClient;
}

describe("ListingsList", () => {
	it("names an active offer by its title", async () => {
		await renderList([createTestListing()]);

		expect(screen.getByRole("button", { name: "Tomaten" })).toBeOnTheScreen();
	});

	it("tells screen readers that a deactivated offer isn't available", async () => {
		await renderList([createTestListing({ status: "deactivated" })]);

		expect(
			screen.getByRole("button", {
				name: "Tomaten. Dieses Angebot ist nicht mehr verfügbar.",
			}),
		).toBeOnTheScreen();
	});

	it("shows a reserved offer as reserved, but not as unavailable", async () => {
		await renderList([createTestListing({ status: "reserved" })]);

		expect(screen.getByRole("button", { name: "Tomaten" })).toBeOnTheScreen();
		expect(screen.getByText("Reserviert")).toBeOnTheScreen();
	});

	it("shows how long an offer runs only in its last week", async () => {
		await renderList([
			createTestListing({ id: "listing-1", endDate: "2026-12-13T22:59:00Z" }),
			createTestListing({ id: "listing-2", endDate: "2026-12-19T22:59:00Z" }),
		]);

		expect(screen.getByText("Noch 2 Tage")).toBeOnTheScreen();
		expect(screen.queryByText("Noch 8 Tage")).not.toBeOnTheScreen();
	});

	it("shows both pills on an ended, deactivated offer", async () => {
		await renderList([
			createTestListing({ status: "deactivated", endDate: "2026-12-10T22:59:00Z" }),
		]);

		expect(screen.getByText("Abgelaufen")).toBeOnTheScreen();
		expect(screen.getByText("Deaktiviert")).toBeOnTheScreen();
	});

	it("tells screen readers that an ended offer isn't available", async () => {
		await renderList([createTestListing({ endDate: "2026-12-10T22:59:00Z" })]);

		expect(
			screen.getByRole("button", {
				name: "Tomaten. Dieses Angebot ist nicht mehr verfügbar.",
			}),
		).toBeOnTheScreen();
	});
});

describe("ListingsList deletion date", () => {
	const ended = createTestListing({ endDate: "2026-12-10T22:59:00Z" });

	it("tells owners when their ended offer will be deleted", async () => {
		setUp({ user: { id: "user-owner", username: "anna", name: "Anna" } });
		await renderList([ended]);

		expect(screen.getByText("Wird am 08.01. gelöscht")).toBeOnTheScreen();
	});

	it("isn't shown on own offers that are still running", async () => {
		setUp({ user: { id: "user-owner", username: "anna", name: "Anna" } });
		await renderList([createTestListing()]);

		expect(screen.queryByText(/gelöscht/)).not.toBeOnTheScreen();
	});

	it("isn't shown on other people's offers", async () => {
		setUp({ user: otherUser });
		await renderList([ended]);

		expect(screen.queryByText(/gelöscht/)).not.toBeOnTheScreen();
	});
});

describe("ListingsList Favoriten button", () => {
	it("lets logged-in users save other people's listings", async () => {
		setUp({ user: otherUser });
		const user = userEvent.setup();
		await renderList([createTestListing({ id: "listing-1" })]);

		const button = screen.getByRole("button", { name: "Merken" });
		expect(button).not.toBeSelected();
		await user.press(button);

		expect(toggleFavorite).toHaveBeenCalledWith({ listingId: "listing-1", isFavorite: false });
	});

	it("shows a saved listing as selected", async () => {
		setUp({ user: otherUser, favoriteIds: ["listing-1"] });
		await renderList([createTestListing({ id: "listing-1" })]);

		expect(screen.getByRole("button", { name: "Merken" })).toBeSelected();
	});

	it("shows and tells how many users saved a listing", async () => {
		setUp({ user: otherUser });
		await renderList([createTestListing({ favoriteCount: 12 })]);

		expect(screen.getByText("12")).toBeOnTheScreen();
		expect(
			screen.getByRole("button", { name: "Merken. Von 12 Personen gemerkt" }),
		).toBeOnTheScreen();
	});

	it("shows only the number on own listings, next to the place and date", async () => {
		setUp({ user: { id: "user-owner", username: "anna", name: "Anna" } });
		await renderList([createTestListing({ favoriteCount: 1 })]);

		expect(screen.getByLabelText("Von einer Person gemerkt")).toBeOnTheScreen();
		expect(screen.queryByRole("button", { name: /Merken/ })).not.toBeOnTheScreen();
	});

	it("isn't shown on own listings", async () => {
		setUp({ user: { id: "user-owner", username: "anna", name: "Anna" } });
		await renderList([createTestListing()]);

		expect(screen.queryByRole("button", { name: "Merken" })).not.toBeOnTheScreen();
	});

	it("opens the login for logged-out users", async () => {
		const user = userEvent.setup();
		await renderList([createTestListing({ favoriteCount: 1 })]);

		await user.press(
			screen.getByRole("button", {
				name: "Melde dich an, um Angebote zu merken. Von einer Person gemerkt",
			}),
		);

		expect(router.push).toHaveBeenCalledWith("/login");
		expect(toggleFavorite).not.toHaveBeenCalled();
	});
});

describe("ListingsList Favoriten", () => {
	it("loads the Favoriten and names the newest saved first", async () => {
		setUp({ user: otherUser, favoriteIds: ["listing-1"] });
		await renderList([createTestListing({ id: "listing-1" })], { favorites: true });

		expect(useListings).toHaveBeenCalledWith(expect.objectContaining({ favorites: true }));
		expect(screen.getByLabelText("Sortierung: Zuletzt gemerkt")).toBeOnTheScreen();
	});

	it("hides a removed favourite right away and counts one less", async () => {
		// listing-2 was just removed: its ID is gone, the loaded list still has it
		setUp({ user: otherUser, favoriteIds: ["listing-1"] });
		await renderList(
			[
				createTestListing({ id: "listing-1", title: "Tomaten" }),
				createTestListing({ id: "listing-2", title: "Äpfel" }),
			],
			{ favorites: true },
		);

		expect(screen.getByText("Tomaten")).toBeOnTheScreen();
		expect(screen.queryByText("Äpfel")).not.toBeOnTheScreen();
		expect(screen.getByText("1 Angebot")).toBeOnTheScreen();
	});

	it("keeps the usual sort names in other lists", async () => {
		await renderList([createTestListing()]);

		expect(screen.getByLabelText("Sortierung: Neueste zuerst")).toBeOnTheScreen();
	});
});

describe("ListingsList Entfernung", () => {
	/** The search results with the given place, like the search screen renders them. */
	const queryClient = new QueryClient();

	function searchList(place?: string) {
		return (
			<QueryClientProvider client={queryClient}>
				<ListingsList header={null} emptyText="Keine Ergebnisse" place={place} />
			</QueryClientProvider>
		);
	}

	function renderSearch(place?: string) {
		mockListings([createTestListing()]);
		return render(searchList(place));
	}

	function lastSort() {
		return jest.mocked(useListings).mock.lastCall?.[0].sort;
	}

	it("is offered in a search with a place", async () => {
		await renderSearch("berlin");

		expect(screen.getByRole("menuitem", { name: "Neueste zuerst" })).toBeOnTheScreen();
		expect(screen.getByRole("menuitem", { name: "Endet bald" })).toBeOnTheScreen();
		expect(screen.getByRole("menuitem", { name: "Entfernung" })).toBeOnTheScreen();
	});

	it("isn't offered without a place", async () => {
		await renderSearch();

		expect(screen.getByRole("menuitem", { name: "Neueste zuerst" })).toBeOnTheScreen();
		expect(screen.queryByRole("menuitem", { name: "Entfernung" })).not.toBeOnTheScreen();
	});

	it("loads the listings nearest first once chosen", async () => {
		const user = userEvent.setup();
		await renderSearch("berlin");

		await user.press(screen.getByRole("menuitem", { name: "Entfernung" }));

		expect(useListings).toHaveBeenLastCalledWith(
			expect.objectContaining({ sort: "nearest", place: "berlin" }),
		);
		expect(screen.getByLabelText("Sortierung: Entfernung")).toBeOnTheScreen();
	});

	it("goes back to Neueste without the place, and stays there with a new place", async () => {
		const user = userEvent.setup();
		const { rerender } = await renderSearch("berlin");
		await user.press(screen.getByRole("menuitem", { name: "Entfernung" }));

		await rerender(searchList());
		expect(lastSort()).toBe("newest");
		expect(screen.getByLabelText("Sortierung: Neueste zuerst")).toBeOnTheScreen();

		await rerender(searchList("hamburg"));
		expect(lastSort()).toBe("newest");
		expect(screen.getByLabelText("Sortierung: Neueste zuerst")).toBeOnTheScreen();
	});

	it("keeps Entfernung when the search changes but keeps a place", async () => {
		const user = userEvent.setup();
		const { rerender } = await renderSearch("berlin");
		await user.press(screen.getByRole("menuitem", { name: "Entfernung" }));

		await rerender(searchList("hamburg"));

		expect(lastSort()).toBe("nearest");
		expect(screen.getByLabelText("Sortierung: Entfernung")).toBeOnTheScreen();
	});
});

/** The scroll view around the listings, found through a listing. */
function getScrollView() {
	let element = screen.getByRole("button", { name: "Tomaten" });
	while (!element.props.refreshControl && element.parent) element = element.parent;
	return element;
}

/** Pulls the list down: calls the scroll view's refresh control. */
async function pullToRefresh() {
	const refreshControl = getScrollView().props.refreshControl as { props: RefreshControlProps };
	await act(async () => {
		refreshControl.props.onRefresh?.();
	});
}

describe("ListingsList saved tomatoes", () => {
	it("also reloads the saved tomatoes, e.g. changed on another device", async () => {
		setUp({ user: otherUser });
		const queryClient = await renderList([createTestListing()]);
		const invalidate = jest.spyOn(queryClient, "invalidateQueries");

		await pullToRefresh();

		expect(invalidate).toHaveBeenCalledWith({ queryKey: FAVORITE_IDS_QUERY_KEY });
	});

	it("also reloads them with each new page", async () => {
		setUp({ user: otherUser });
		const queryClient = await renderList([createTestListing()], { hasNextPage: true });
		const invalidate = jest.spyOn(queryClient, "invalidateQueries");

		await act(async () => {
			const onEndReached = getScrollView().props.onEndReached as () => void;
			onEndReached();
		});

		expect(fetchNextPage).toHaveBeenCalled();
		expect(invalidate).toHaveBeenCalledWith({ queryKey: FAVORITE_IDS_QUERY_KEY });
	});
});

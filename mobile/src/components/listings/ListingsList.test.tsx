import type { ListingResponse } from "@food-swap/shared/types";
import { describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";

import { ListingsList } from "@/components/listings/ListingsList";
import { useListings } from "@/hooks/useListings";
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

// The fixture's offers end on 2026-12-31
const LOADED_AT = new Date("2026-12-11T12:00:00Z").getTime();

async function renderList(listings: ListingResponse[]) {
	jest.mocked(useListings).mockReturnValue({
		data: { pages: [{ data: listings, meta: { total: listings.length } }] },
		dataUpdatedAt: LOADED_AT,
		isPending: false,
		isError: false,
		isFetching: false,
		reload: jest.fn(),
		listings,
		fetchNextPage: jest.fn(),
		hasNextPage: false,
		isPlaceholderData: false,
		isFetchingNextPage: false,
		isFetchNextPageError: false,
	} as unknown as ReturnType<typeof useListings>);
	await render(<ListingsList header={null} emptyText="Keine Angebote" />);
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

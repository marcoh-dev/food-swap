import type { CurrentUser, ListingResponse } from "@food-swap/shared/types";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, userEvent, within } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { LISTINGS_MAP_QUERY_KEY } from "@/api/listings";
import ListingDetail from "@/app/listings/[id]";
import { useAuth } from "@/components/AuthProvider";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useListing } from "@/hooks/useListing";
import { HOME_ROUTE } from "@/lib/routes";
import { createTestListing } from "@/test/fixtures";

// A real UUID: the page checks the ID before loading
const LISTING_ID = "35ecf9dd-324a-4a9e-ba22-aed6a682b9a9";

const mockRouter = {
	push: jest.fn(),
	back: jest.fn(),
	canGoBack: jest.fn(() => true),
	dismissTo: jest.fn(),
};

jest.mock("expo-router", () => ({
	useLocalSearchParams: () => ({ id: "35ecf9dd-324a-4a9e-ba22-aed6a682b9a9" }),
	useRouter: () => mockRouter,
	// Wraps its child (asChild) in a view named after the target, so tests can check where it leads
	Link: ({ href, children }: { href: string; children: ReactNode }) => {
		const { View } = jest.requireActual<typeof import("react-native")>("react-native");
		return <View testID={`link:${href}`}>{children}</View>;
	},
}));
jest.mock("react-native-keyboard-controller", () => ({
	KeyboardAwareScrollView:
		jest.requireActual<typeof import("react-native")>("react-native").ScrollView,
}));
jest.mock("react-native-safe-area-context", () => ({
	useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
jest.mock("@/components/AuthProvider", () => ({ useAuth: jest.fn() }));
jest.mock("@/hooks/useCurrentUser", () => ({ useCurrentUser: jest.fn() }));
jest.mock("@/hooks/useListing", () => ({ useListing: jest.fn() }));
// Stubs: this test is about who sees what and where deleting leads, not about the actions and the
// chat themselves; the stub's button stands for a finished delete
jest.mock("@/components/listings/ListingOwnerActions", () => {
	const { Pressable, Text } = jest.requireActual<typeof import("react-native")>("react-native");
	return {
		ListingOwnerActions: ({ onDeleted }: { onDeleted?: () => void }) => (
			<Pressable accessibilityRole="button" onPress={onDeleted}>
				<Text>Owner actions</Text>
			</Pressable>
		),
	};
});
jest.mock("@/components/ListingChatCard", () => {
	const { Text } = jest.requireActual<typeof import("react-native")>("react-native");
	return { ListingChatCard: () => <Text>Chat card</Text> };
});
jest.mock("@/components/OfflineBanner", () => ({ OfflineBanner: () => null }));
jest.mock("@/components/FavoriteButton", () => {
	const { Text } = jest.requireActual<typeof import("react-native")>("react-native");
	return {
		FavoriteButton: ({ isLoggedIn }: { isLoggedIn: boolean }) => (
			<Text>{isLoggedIn ? "Favoriten button" : "Login button"}</Text>
		),
	};
});

const owner: CurrentUser = { id: "user-owner", username: "anna", name: "Anna" };
const otherUser: CurrentUser = { id: "user-other", username: "ole", name: "Ole" };

function setUp({ user }: { user: CurrentUser | null }) {
	jest.mocked(useAuth).mockReturnValue({
		isLoggedIn: user !== null,
		logIn: jest.fn(),
		logOut: jest.fn(),
	} as unknown as ReturnType<typeof useAuth>);
	jest.mocked(useCurrentUser).mockReturnValue({
		data: user ?? undefined,
	} as ReturnType<typeof useCurrentUser>);
}

async function renderDetail(
	listing: ListingResponse = createTestListing({ id: LISTING_ID }),
	{ isPlaceholderData = false } = {},
) {
	jest.mocked(useListing).mockReturnValue({
		data: listing,
		dataUpdatedAt: Date.now(),
		error: null,
		isError: false,
		isFetching: false,
		isPlaceholderData,
		refetch: jest.fn(),
	} as unknown as ReturnType<typeof useListing>);

	// No cleanup timers (gcTime), so Jest can exit after the tests
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false, gcTime: Infinity } },
	});
	// The map's offers: a plain list under the same cache key as the offers list's pages
	queryClient.setQueryData(LISTINGS_MAP_QUERY_KEY, [listing]);
	const wrapper = ({ children }: { children: ReactNode }) => (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	);
	return render(<ListingDetail />, { wrapper });
}

beforeEach(() => {
	jest.clearAllMocks();
	mockRouter.canGoBack.mockReturnValue(true);
});

describe("ListingDetail", () => {
	it("shows the owner the actions instead of the chat", async () => {
		setUp({ user: owner });
		await renderDetail();

		expect(screen.getByText("Owner actions")).toBeOnTheScreen();
		expect(screen.queryByText("Chat card")).not.toBeOnTheScreen();
	});

	it("links the owner's name to the owner's own profile tab", async () => {
		setUp({ user: owner });
		await renderDetail();

		const link = screen.getByTestId("link:/me");
		expect(within(link).getByLabelText("Angeboten von Anna")).toBeOnTheScreen();
	});

	it("links the owner's name to their public profile for other users", async () => {
		setUp({ user: otherUser });
		await renderDetail();

		const link = screen.getByTestId("link:/users/user-owner");
		expect(within(link).getByLabelText("Angeboten von Anna")).toBeOnTheScreen();
	});

	it("links the owner's name to their public profile for logged-out users", async () => {
		setUp({ user: null });
		await renderDetail();

		expect(screen.getByTestId("link:/users/user-owner")).toBeOnTheScreen();
	});

	it("shows other users the chat, not the actions", async () => {
		setUp({ user: otherUser });
		await renderDetail();

		expect(screen.getByText("Chat card")).toBeOnTheScreen();
		expect(screen.queryByText("Owner actions")).not.toBeOnTheScreen();
	});

	it("shows logged-out users neither", async () => {
		setUp({ user: null });
		await renderDetail();

		expect(screen.getByText("Melde dich an, um Anna zu schreiben.")).toBeOnTheScreen();
		expect(screen.queryByText("Owner actions")).not.toBeOnTheScreen();
		expect(screen.queryByText("Chat card")).not.toBeOnTheScreen();
	});

	it("shows the Favoriten button on the photo to everyone but the owner", async () => {
		setUp({ user: otherUser });
		await renderDetail();
		expect(screen.getByText("Favoriten button")).toBeOnTheScreen();

		setUp({ user: owner });
		await renderDetail();
		expect(screen.queryByText(/button$/)).not.toBeOnTheScreen();

		// Logged out, it leads to the login
		setUp({ user: null });
		await renderDetail();
		expect(screen.getByText("Login button")).toBeOnTheScreen();
	});

	it("tells owners as text how many users saved their listing", async () => {
		const listing = createTestListing({ id: LISTING_ID, favoriteCount: 10 });
		setUp({ user: owner });
		await renderDetail(listing);
		expect(screen.getByText("Von 10 Personen gemerkt")).toBeOnTheScreen();

		setUp({ user: otherUser });
		await renderDetail(listing);
		expect(screen.queryByText("Von 10 Personen gemerkt")).not.toBeOnTheScreen();

		// Nothing to tell while nobody saved it
		setUp({ user: owner });
		await renderDetail(createTestListing({ id: LISTING_ID }));
		expect(screen.queryByText(/gemerkt/)).not.toBeOnTheScreen();
	});

	it("says that a deactivated offer isn't available", async () => {
		setUp({ user: otherUser });
		await renderDetail(createTestListing({ id: LISTING_ID, status: "deactivated" }));

		expect(screen.getByText("Dieses Angebot ist nicht mehr verfügbar.")).toBeOnTheScreen();
	});

	it("says that an offer is reserved", async () => {
		setUp({ user: otherUser });
		await renderDetail(createTestListing({ id: LISTING_ID, status: "reserved" }));

		expect(screen.getByText("Dieses Angebot ist reserviert.")).toBeOnTheScreen();
		expect(
			screen.queryByText("Dieses Angebot ist nicht mehr verfügbar."),
		).not.toBeOnTheScreen();
	});

	it("shows an ended offer as ended and not available", async () => {
		setUp({ user: otherUser });
		await renderDetail(createTestListing({ id: LISTING_ID, endDate: "2026-01-31T22:59:00Z" }));

		expect(screen.getByText("Abgelaufen")).toBeOnTheScreen();
		expect(screen.getByText("Dieses Angebot ist nicht mehr verfügbar.")).toBeOnTheScreen();
	});

	it("opens while the map's offers are cached and the listing is still the list's copy", async () => {
		setUp({ user: otherUser });
		await renderDetail(createTestListing({ id: LISTING_ID, title: "Äpfel" }), {
			isPlaceholderData: true,
		});

		expect(screen.getByText("Äpfel")).toBeOnTheScreen();
	});

	it("goes back after the owner deleted the listing", async () => {
		setUp({ user: owner });
		const user = userEvent.setup();
		await renderDetail();

		await user.press(screen.getByRole("button", { name: "Owner actions" }));

		expect(mockRouter.back).toHaveBeenCalled();
	});

	it("goes to the offers after deleting when there's no screen to go back to (opened by a link)", async () => {
		mockRouter.canGoBack.mockReturnValue(false);
		setUp({ user: owner });
		const user = userEvent.setup();
		await renderDetail();

		await user.press(screen.getByRole("button", { name: "Owner actions" }));

		expect(mockRouter.dismissTo).toHaveBeenCalledWith(HOME_ROUTE);
		expect(mockRouter.back).not.toHaveBeenCalled();
	});
});

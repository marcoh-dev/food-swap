// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { addFavoriteAction, removeFavoriteAction } from "@/app/favorites/actions";
import { FavoriteButton } from "@/components/listing/FavoriteButton";
import { showToast } from "@/components/shared/Toast";
import { applyFavoriteChange, favoriteIdsQueryKey } from "@/lib/favoriteCache";
import { useChatStore } from "@/store/chat.store";

vi.mock("@/app/favorites/actions", () => ({
	addFavoriteAction: vi.fn(),
	getFavoriteIdsAction: vi.fn(() => new Promise(() => {})),
	removeFavoriteAction: vi.fn(),
}));
// Collects the socket listeners, so the tests can send events
const listeners = vi.hoisted(() => new Map<string, (payload: unknown) => void>());
vi.mock("@/socket", () => ({
	socket: {
		on: (event: string, listener: (payload: unknown) => void) => listeners.set(event, listener),
		off: (event: string) => listeners.delete(event),
	},
}));
vi.mock("@/components/shared/Toast", () => ({ showToast: vi.fn() }));
const refresh = vi.fn();
vi.mock("next/navigation", () => ({
	useRouter: () => ({ refresh }),
	usePathname: () => "/listings",
	useSearchParams: () => new URLSearchParams("category=obst"),
}));

let queryClient: QueryClient;

function favoriteButton({ ownerId = "owner-1", count = 0 } = {}) {
	return (
		<QueryClientProvider client={queryClient}>
			<FavoriteButton listingId="listing-1" ownerId={ownerId} count={count} />
		</QueryClientProvider>
	);
}

const renderButton = (props?: Parameters<typeof favoriteButton>[0]) =>
	render(favoriteButton(props));

const button = () => screen.queryByRole("button", { name: /^Merken/ });

beforeEach(() => {
	vi.clearAllMocks();
	queryClient = new QueryClient({
		// Saved IDs count as up to date, so the test's IDs aren't loaded again
		defaultOptions: { queries: { retry: false, staleTime: Infinity } },
	});
	useChatStore.setState({ userId: "user-1" });
	queryClient.setQueryData(favoriteIdsQueryKey("user-1"), []);
});

describe("FavoriteButton", () => {
	it("is hidden on own listings, even with a number", () => {
		renderButton({ ownerId: "user-1", count: 3 });

		expect(button()).toBeNull();
		expect(screen.queryByText(/gemerkt/)).toBeNull();
	});

	it("is hidden until the saved IDs are loaded", () => {
		queryClient.removeQueries({ queryKey: favoriteIdsQueryKey("user-1") });
		renderButton();

		expect(button()).toBeNull();
	});

	it("shows and tells how many users saved the listing", () => {
		renderButton({ count: 12 });

		expect(
			screen.getByRole("button", { name: "Merken. Von 12 Personen gemerkt" }),
		).toHaveTextContent("12");
	});

	it("links to the login while logged out, which leads back to the page", () => {
		useChatStore.setState({ userId: null });
		renderButton({ count: 1 });

		expect(
			screen.getByRole("link", {
				name: "Melde dich an, um Angebote zu merken. Von einer Person gemerkt",
			}),
		).toHaveAttribute("href", "/login?redirect=%2Flistings%3Fcategory%3Dobst");
		expect(button()).toBeNull();
	});

	it("saves the listing", async () => {
		vi.mocked(addFavoriteAction).mockResolvedValue({ data: null });
		renderButton();

		expect(button()).toHaveAttribute("aria-pressed", "false");
		await userEvent.click(button()!);

		expect(addFavoriteAction).toHaveBeenCalledWith("listing-1");
		expect(button()).toHaveAttribute("aria-pressed", "true");
	});

	it("counts the own click until the page has loaded the new number", async () => {
		vi.mocked(addFavoriteAction).mockResolvedValue({ data: null });
		const { rerender } = renderButton({ count: 3 });

		await userEvent.click(screen.getByRole("button"));
		expect(screen.getByRole("button")).toHaveTextContent("4");

		// The loaded number already contains the click
		rerender(favoriteButton({ count: 4 }));
		expect(screen.getByRole("button")).toHaveTextContent("4");
	});

	it("counts down when removing, to no number at 0", async () => {
		vi.mocked(removeFavoriteAction).mockResolvedValue({ data: null });
		queryClient.setQueryData(favoriteIdsQueryKey("user-1"), ["listing-1"]);
		renderButton({ count: 1 });

		await userEvent.click(screen.getByRole("button"));

		expect(button()).toHaveTextContent("");
	});

	it("shows the live number", () => {
		renderButton({ count: 3 });

		act(() =>
			listeners.get("favoriteCountChanged")?.({ listingId: "other", favoriteCount: 7 }),
		);
		expect(button()).toHaveTextContent("3");

		act(() =>
			listeners.get("favoriteCountChanged")?.({ listingId: "listing-1", favoriteCount: 4 }),
		);
		expect(button()).toHaveTextContent("4");
	});

	it("counts a change from another device only once", () => {
		renderButton({ count: 3 });

		// The order from the server, before the first change is rendered
		act(() => {
			applyFavoriteChange(queryClient, "user-1", {
				listingId: "listing-1",
				isFavorite: true,
			});
			listeners.get("favoriteCountChanged")?.({ listingId: "listing-1", favoriteCount: 4 });
		});

		expect(button()).toHaveAttribute("aria-pressed", "true");
		expect(button()).toHaveTextContent("4");
	});

	it("goes back to the number from before when saving fails", async () => {
		vi.mocked(addFavoriteAction).mockResolvedValue({ error: "failed" });
		renderButton({ count: 3 });

		await userEvent.click(screen.getByRole("button"));

		await vi.waitFor(() => expect(showToast).toHaveBeenCalled());
		expect(screen.getByRole("button")).toHaveTextContent("3");
	});

	it("removes a saved listing", async () => {
		vi.mocked(removeFavoriteAction).mockResolvedValue({ data: null });
		queryClient.setQueryData(favoriteIdsQueryKey("user-1"), ["listing-1"]);
		renderButton();

		await userEvent.click(button()!);

		expect(removeFavoriteAction).toHaveBeenCalledWith("listing-1");
		expect(button()).toHaveAttribute("aria-pressed", "false");
	});

	it("changes back and shows a toast when saving fails", async () => {
		vi.mocked(addFavoriteAction).mockResolvedValue({ error: "failed" });
		renderButton();

		await userEvent.click(button()!);

		await vi.waitFor(() => expect(showToast).toHaveBeenCalledWith("favorite-add-error"));
		expect(button()).toHaveAttribute("aria-pressed", "false");
	});
});

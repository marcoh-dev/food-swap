import type { ListingStatus } from "@food-swap/shared/types";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, userEvent } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { Alert, type AlertButton } from "react-native";

import { deleteListing, updateListingStatus } from "@/api/listings";
import { ListingOwnerActions } from "@/components/listings/ListingOwnerActions";
import { createTestListing } from "@/test/fixtures";

const mockRouter = {
	push: jest.fn(),
	back: jest.fn(),
	canGoBack: jest.fn(() => true),
	dismissTo: jest.fn(),
};

jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));
jest.mock("@/api/listings", () => ({
	...jest.requireActual<object>("@/api/listings"),
	deleteListing: jest.fn(),
	updateListingStatus: jest.fn(),
}));
// The real menu is native on iOS (SwiftUI), which Jest can't render; the stub offers its
// choices as buttons, so the tests are about what the actions do with them
jest.mock("@/components/listings/ListingStatusMenu", () => {
	const { Pressable, Text } = jest.requireActual<typeof import("react-native")>("react-native");
	return {
		ListingStatusMenu: ({
			onStatusChange,
			onDelete,
		}: {
			onStatusChange: (status: ListingStatus) => void;
			onDelete: () => void;
		}) => (
			<>
				<Pressable accessibilityRole="button" onPress={() => onStatusChange("reserved")}>
					<Text>Reserviert</Text>
				</Pressable>
				<Pressable accessibilityRole="button" onPress={onDelete}>
					<Text>Löschen</Text>
				</Pressable>
			</>
		),
	};
});
// Toasts need native code, which tests don't have
jest.mock("@/lib/toast", () => ({ showToast: jest.fn() }));

async function renderActions({ onDeleted }: { onDeleted?: () => void } = {}) {
	// No cleanup timers (gcTime), so Jest can exit after the tests
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: false, gcTime: Infinity },
			mutations: { gcTime: Infinity },
		},
	});
	const wrapper = ({ children }: { children: ReactNode }) => (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	);
	return render(<ListingOwnerActions listing={createTestListing()} onDeleted={onDeleted} />, {
		wrapper,
	});
}

const button = (name: string) => screen.getByRole("button", { name });

/** Presses a button of the delete alert, like the user would. */
async function pressAlertButton(text: string) {
	const buttons = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2] as AlertButton[];
	await act(async () => buttons.find((item) => item.text === text)?.onPress?.());
}

beforeEach(() => {
	jest.clearAllMocks();
	onlineManager.setOnline(true);
	mockRouter.canGoBack.mockReturnValue(true);
	jest.spyOn(Alert, "alert").mockImplementation(() => {});
	jest.mocked(updateListingStatus).mockResolvedValue(undefined);
	jest.mocked(deleteListing).mockResolvedValue(undefined);
});

describe("ListingOwnerActions", () => {
	it("opens the edit form", async () => {
		const user = userEvent.setup();
		await renderActions();

		await user.press(button("Bearbeiten"));

		expect(mockRouter.push).toHaveBeenCalledWith("/listings/listing-1/edit");
	});

	describe("status", () => {
		it("changes the status", async () => {
			const user = userEvent.setup();
			await renderActions();

			await user.press(button("Reserviert"));

			// Only the first argument: TanStack Query adds its context as a second one
			expect(jest.mocked(updateListingStatus).mock.calls[0]?.[0]).toEqual({
				id: "listing-1",
				status: "reserved",
			});
		});

		it("shows an error when the change fails", async () => {
			jest.mocked(updateListingStatus).mockRejectedValue(new Error("Server error"));
			const user = userEvent.setup();
			await renderActions();

			await user.press(button("Reserviert"));

			expect(
				await screen.findByText(
					"Der Status konnte nicht geändert werden. Bitte versuche es später noch mal.",
				),
			).toBeOnTheScreen();
		});

		it("shows the offline notice instead of waiting until the app is online again", async () => {
			onlineManager.setOnline(false);
			const user = userEvent.setup();
			await renderActions();

			await user.press(button("Reserviert"));

			expect(
				screen.getByText(
					"Du bist offline. Versuche es noch mal, wenn du wieder online bist.",
				),
			).toBeOnTheScreen();
			expect(updateListingStatus).not.toHaveBeenCalled();
		});
	});

	describe("delete", () => {
		it("asks first", async () => {
			const user = userEvent.setup();
			await renderActions();

			await user.press(button("Löschen"));

			expect(Alert.alert).toHaveBeenCalledWith(
				"Angebot wirklich löschen?",
				"Dieser Schritt kann nicht rückgängig gemacht werden.",
				expect.anything(),
			);
			expect(deleteListing).not.toHaveBeenCalled();
		});

		it("deletes the listing and tells the screen (e.g. the detail page closes)", async () => {
			const onDeleted = jest.fn();
			const user = userEvent.setup();
			await renderActions({ onDeleted });

			await user.press(button("Löschen"));
			await pressAlertButton("Endgültig löschen");

			expect(jest.mocked(deleteListing).mock.calls[0]?.[0]).toBe("listing-1");
			expect(onDeleted).toHaveBeenCalled();
		});

		it("stays on the screen without onDeleted (in a list)", async () => {
			const user = userEvent.setup();
			await renderActions();

			await user.press(button("Löschen"));
			await pressAlertButton("Endgültig löschen");

			expect(deleteListing).toHaveBeenCalled();
			expect(mockRouter.back).not.toHaveBeenCalled();
			expect(mockRouter.dismissTo).not.toHaveBeenCalled();
		});

		it("does nothing when cancelled", async () => {
			const user = userEvent.setup();
			await renderActions();

			await user.press(button("Löschen"));
			await pressAlertButton("Abbrechen");

			expect(deleteListing).not.toHaveBeenCalled();
		});

		it("shows an error when deleting fails", async () => {
			jest.mocked(deleteListing).mockRejectedValue(new Error("Server error"));
			const user = userEvent.setup();
			await renderActions();

			await user.press(button("Löschen"));
			await pressAlertButton("Endgültig löschen");

			expect(
				await screen.findByText("Das Angebot konnte nicht gelöscht werden."),
			).toBeOnTheScreen();
			expect(mockRouter.back).not.toHaveBeenCalled();
		});

		it("shows the offline notice instead of deleting", async () => {
			onlineManager.setOnline(false);
			const user = userEvent.setup();
			await renderActions();

			await user.press(button("Löschen"));
			await pressAlertButton("Endgültig löschen");

			expect(
				screen.getByText(
					"Du bist offline. Versuche es noch mal, wenn du wieder online bist.",
				),
			).toBeOnTheScreen();
			expect(deleteListing).not.toHaveBeenCalled();
		});
	});
});

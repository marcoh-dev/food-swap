import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { render, screen, userEvent } from "@testing-library/react-native";
import type { ReactElement } from "react";

import { ListingMapPreview } from "@/components/listings/ListingMapPreview";
import { createTestListing } from "@/test/fixtures";

const mockPush = jest.fn();

// Stands in for the router's Link: a tap opens the link's address
jest.mock("expo-router", () => ({
	Link: ({
		href,
		children,
	}: {
		href: string;
		children: ReactElement<{ onPress?: () => void }>;
	}) =>
		jest
			.requireActual<typeof import("react")>("react")
			.cloneElement(children, { onPress: () => mockPush(href) }),
}));

beforeEach(() => {
	jest.resetAllMocks();
});

describe("ListingMapPreview", () => {
	it("shows the title, the type on the photo and the category", async () => {
		await render(<ListingMapPreview listing={createTestListing()} />);

		expect(screen.getByText("Tomaten")).toBeOnTheScreen();
		expect(screen.getByLabelText("Verschenken")).toBeOnTheScreen();
		expect(screen.getByText("Gemüse")).toBeOnTheScreen();
	});

	it("shows the end only in the last week", async () => {
		// The test offer ends on 31.12.
		jest.useFakeTimers({ now: new Date("2026-12-26T12:00:00Z") });
		const { rerender } = await render(<ListingMapPreview listing={createTestListing()} />);
		expect(screen.getByText("Noch 5 Tage")).toBeOnTheScreen();

		jest.setSystemTime(new Date("2026-12-01T12:00:00Z"));
		await rerender(<ListingMapPreview listing={createTestListing({ id: "listing-2" })} />);
		expect(screen.queryByText(/Noch|Bis/)).not.toBeOnTheScreen();
		jest.useRealTimers();
	});

	it("opens the offer", async () => {
		const user = userEvent.setup();
		await render(<ListingMapPreview listing={createTestListing({ id: "listing-7" })} />);

		await user.press(screen.getByRole("button", { name: "Tomaten" }));

		expect(mockPush).toHaveBeenCalledWith("/listings/listing-7");
	});
});

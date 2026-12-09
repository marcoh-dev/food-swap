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
	it("shows the title and the place", async () => {
		await render(<ListingMapPreview listing={createTestListing()} />);

		expect(screen.getByText("Tomaten")).toBeOnTheScreen();
		expect(screen.getByText("22301 Hamburg")).toBeOnTheScreen();
	});

	it("opens the offer", async () => {
		const user = userEvent.setup();
		await render(<ListingMapPreview listing={createTestListing({ id: "listing-7" })} />);

		await user.press(screen.getByRole("button", { name: "Tomaten" }));

		expect(mockPush).toHaveBeenCalledWith("/listings/listing-7");
	});
});

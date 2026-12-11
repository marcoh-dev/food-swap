import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen, userEvent } from "@testing-library/react-native";

import { MapMarkerPreview } from "@/components/listings/MapMarkerPreview";
import { createTestListing } from "@/test/fixtures";

jest.mock("expo-router", () => ({
	Link: ({ children }: { children: unknown }) => children,
}));

const LISTINGS = [
	createTestListing({ id: "a", title: "Tomaten" }),
	createTestListing({ id: "b", title: "Äpfel" }),
	createTestListing({ id: "c", title: "Brot" }),
];

beforeEach(() => {
	jest.resetAllMocks();
});

describe("MapMarkerPreview", () => {
	it("shows one offer without arrows", async () => {
		await render(<MapMarkerPreview listings={LISTINGS.slice(0, 1)} onClose={jest.fn()} />);

		expect(screen.getByText("1 Angebot in 22301 Hamburg")).toBeOnTheScreen();
		expect(screen.getByRole("button", { name: "Tomaten" })).toBeOnTheScreen();
		expect(screen.queryByRole("button", { name: "Nächstes Angebot" })).not.toBeOnTheScreen();
	});

	it("pages through several offers with the arrows", async () => {
		const user = userEvent.setup();
		await render(<MapMarkerPreview listings={LISTINGS} onClose={jest.fn()} />);

		expect(screen.getByText("Angebot 1 von 3 in 22301 Hamburg")).toBeOnTheScreen();
		expect(screen.getByRole("button", { name: "Vorheriges Angebot" })).toBeDisabled();

		await user.press(screen.getByRole("button", { name: "Nächstes Angebot" }));
		expect(screen.getByRole("button", { name: "Äpfel" })).toBeOnTheScreen();

		await user.press(screen.getByRole("button", { name: "Nächstes Angebot" }));
		expect(screen.getByText("Angebot 3 von 3 in 22301 Hamburg")).toBeOnTheScreen();
		expect(screen.getByRole("button", { name: "Brot" })).toBeOnTheScreen();
		expect(screen.getByRole("button", { name: "Nächstes Angebot" })).toBeDisabled();

		await user.press(screen.getByRole("button", { name: "Vorheriges Angebot" }));
		expect(screen.getByRole("button", { name: "Äpfel" })).toBeOnTheScreen();
	});

	it("pages through several offers by swiping", async () => {
		await render(<MapMarkerPreview listings={LISTINGS} onClose={jest.fn()} />);
		// The cards are as wide as the space between the arrows, measured on layout
		await fireEvent(screen.getByTestId("map-preview-cards"), "layout", {
			nativeEvent: { layout: { x: 0, y: 0, width: 200, height: 100 } },
		});

		await fireEvent(screen.getByTestId("map-preview-pages"), "momentumScrollEnd", {
			nativeEvent: { contentOffset: { x: 200, y: 0 } },
		});

		expect(screen.getByText("Angebot 2 von 3 in 22301 Hamburg")).toBeOnTheScreen();
		expect(screen.getByRole("button", { name: "Äpfel" })).toBeOnTheScreen();
		// The other cards are only there for swiping, not for screen readers
		expect(screen.queryByRole("button", { name: "Tomaten" })).not.toBeOnTheScreen();
	});

	it("shows the last offer when the marker has fewer after reloading", async () => {
		const user = userEvent.setup();
		const { rerender } = await render(
			<MapMarkerPreview listings={LISTINGS} onClose={jest.fn()} />,
		);
		await user.press(screen.getByRole("button", { name: "Nächstes Angebot" }));
		await user.press(screen.getByRole("button", { name: "Nächstes Angebot" }));

		await rerender(<MapMarkerPreview listings={LISTINGS.slice(0, 2)} onClose={jest.fn()} />);

		expect(screen.getByText("Angebot 2 von 2 in 22301 Hamburg")).toBeOnTheScreen();
		expect(screen.getByRole("button", { name: "Äpfel" })).toBeOnTheScreen();
	});

	it("closes", async () => {
		const user = userEvent.setup();
		const onClose = jest.fn();
		await render(<MapMarkerPreview listings={LISTINGS} onClose={onClose} />);

		await user.press(screen.getByRole("button", { name: "Vorschau schließen" }));

		expect(onClose).toHaveBeenCalled();
	});
});

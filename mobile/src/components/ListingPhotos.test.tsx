import type { ListingImage } from "@food-swap/shared/types";
import { describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";

import { ListingPhotos } from "@/components/ListingPhotos";

jest.mock("@/env", () => ({ getEnv: () => ({ EXPO_PUBLIC_API_URL: "http://api.test" }) }));

const photo = (id: string): ListingImage => ({ id, url: `https://example.com/${id}.jpg` });

/** Whether the photos can be swiped: the scroll view around the photo with this label. */
function isSwipeable(label: string) {
	let element = screen.getByLabelText(label);
	while (element.props.scrollEnabled === undefined && element.parent) element = element.parent;
	return element.props.scrollEnabled !== false;
}

describe("ListingPhotos", () => {
	it("reads each photo with its position and the title", async () => {
		await render(<ListingPhotos images={[photo("a"), photo("b")]} title="Tomaten" />);

		expect(screen.getByLabelText("Foto 1 von 2: Tomaten")).toBeOnTheScreen();
		expect(screen.getByLabelText("Foto 2 von 2: Tomaten")).toBeOnTheScreen();
		expect(screen.getByTestId("listing-photo-dots")).toBeOnTheScreen();
		expect(isSwipeable("Foto 1 von 2: Tomaten")).toBe(true);
	});

	it("shows a single photo without dots, read as the title", async () => {
		await render(<ListingPhotos images={[photo("a")]} title="Tomaten" />);

		expect(screen.getByLabelText("Tomaten")).toBeOnTheScreen();
		expect(screen.queryByTestId("listing-photo-dots")).not.toBeOnTheScreen();
		// Nothing to swipe to, so it doesn't bounce sideways on iOS
		expect(isSwipeable("Tomaten")).toBe(false);
	});

	it("shows the placeholder for a listing without photos", async () => {
		// The placeholder is decoration, so there's nothing to read out
		await render(<ListingPhotos images={[]} title="Tomaten" />);

		expect(screen.queryByLabelText(/Tomaten/)).not.toBeOnTheScreen();
		expect(screen.queryByTestId("listing-photo-dots")).not.toBeOnTheScreen();
	});
});

import type { ListingImage } from "@food-swap/shared/types";
import { describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";

import { ListingPhotos } from "@/components/ListingPhotos";

jest.mock("@/env", () => ({ getEnv: () => ({ EXPO_PUBLIC_API_URL: "http://api.test" }) }));

const photo = (id: string): ListingImage => ({ id, url: `https://example.com/${id}.jpg` });

describe("ListingPhotos", () => {
	it("reads each photo with its position and the title", async () => {
		await render(<ListingPhotos images={[photo("a"), photo("b")]} title="Tomaten" />);

		expect(screen.getByLabelText("Foto 1 von 2: Tomaten")).toBeOnTheScreen();
		expect(screen.getByLabelText("Foto 2 von 2: Tomaten")).toBeOnTheScreen();
		expect(screen.getByTestId("listing-photo-dots")).toBeOnTheScreen();
	});

	it("shows a single photo without dots, read as the title", async () => {
		await render(<ListingPhotos images={[photo("a")]} title="Tomaten" />);

		expect(screen.getByLabelText("Tomaten")).toBeOnTheScreen();
		expect(screen.queryByTestId("listing-photo-dots")).not.toBeOnTheScreen();
	});

	it("shows the placeholder for a listing without photos", async () => {
		// The placeholder is decoration, so there's nothing to read out
		await render(<ListingPhotos images={[]} title="Tomaten" />);

		expect(screen.queryByLabelText(/Tomaten/)).not.toBeOnTheScreen();
		expect(screen.queryByTestId("listing-photo-dots")).not.toBeOnTheScreen();
	});
});

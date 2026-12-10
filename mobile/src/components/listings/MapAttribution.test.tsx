import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { render, screen, userEvent } from "@testing-library/react-native";
import { ActionSheetIOS, Linking } from "react-native";

import { MapAttribution } from "@/components/listings/MapAttribution";

const CREDITS = "Kartendaten: OpenFreeMap, OpenMapTiles, OpenStreetMap";

/** Presses the credits and chooses the entry at `index` in the sheet; iOS is the test platform. */
async function chooseInSheet(index: number) {
	const showSheet = jest
		.spyOn(ActionSheetIOS, "showActionSheetWithOptions")
		.mockImplementation((_options, callback) => callback(index));
	const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue();
	await render(<MapAttribution />);

	await userEvent.press(screen.getByRole("button", { name: CREDITS }));

	return { showSheet, openURL };
}

beforeEach(() => {
	jest.resetAllMocks();
});

describe("MapAttribution", () => {
	it("names the map's sources", async () => {
		await render(<MapAttribution />);

		expect(screen.getByText("OpenFreeMap © OpenMapTiles © OpenStreetMap")).toBeOnTheScreen();
	});

	it("lists the sources in the sheet, like MapLibre's i", async () => {
		const { showSheet } = await chooseInSheet(3);

		expect(showSheet).toHaveBeenCalledWith(
			{
				title: "Kartendaten",
				options: ["OpenFreeMap", "© OpenMapTiles", "© OpenStreetMap", "Abbrechen"],
				cancelButtonIndex: 3,
			},
			expect.any(Function),
		);
	});

	it("opens the chosen source's page", async () => {
		const { openURL } = await chooseInSheet(2);

		expect(openURL).toHaveBeenCalledWith("https://www.openstreetmap.org/copyright");
	});

	it("opens nothing when cancelled", async () => {
		const { openURL } = await chooseInSheet(3);

		expect(openURL).not.toHaveBeenCalled();
	});
});

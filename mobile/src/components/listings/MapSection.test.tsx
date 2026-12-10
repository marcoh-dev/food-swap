import { describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";

import { MapSection } from "@/components/listings/MapSection";

let mockIsExpoGo = false;

jest.mock("expo", () => ({ isRunningInExpoGo: () => mockIsExpoGo }));
// Stands in for the real map, which needs MapLibre's native code
jest.mock("@/components/listings/ListingsMap", () => ({
	ListingsMap: () => {
		const { Text: MockText } =
			jest.requireActual<typeof import("react-native")>("react-native");
		return <MockText>Karte</MockText>;
	},
}));

describe("MapSection", () => {
	it("shows the map in the installed app", async () => {
		mockIsExpoGo = false;
		await render(<MapSection />);

		expect(screen.getByText("Karte")).toBeOnTheScreen();
	});

	it("shows a note instead in Expo Go", async () => {
		mockIsExpoGo = true;
		await render(<MapSection />);

		expect(screen.getByText(/nicht in Expo Go/)).toBeOnTheScreen();
		expect(screen.queryByText("Karte")).not.toBeOnTheScreen();
	});
});

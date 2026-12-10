import { describe, expect, it, jest } from "@jest/globals";
import { render, screen, userEvent } from "@testing-library/react-native";

import { MapConsent } from "@/components/listings/MapConsent";

describe("MapConsent", () => {
	it("tells what is sent to OpenFreeMap", async () => {
		await render(<MapConsent onAgree={jest.fn()} />);

		expect(screen.getByRole("heading", { name: "Karte von OpenFreeMap" })).toBeOnTheScreen();
		expect(
			screen.getByText(/IP-Adresse und der angezeigte Kartenausschnitt/),
		).toBeOnTheScreen();
	});

	it("loads the map on agreeing", async () => {
		const user = userEvent.setup();
		const onAgree = jest.fn();
		await render(<MapConsent onAgree={onAgree} />);

		await user.press(screen.getByRole("button", { name: "Karte laden" }));

		expect(onAgree).toHaveBeenCalled();
	});
});

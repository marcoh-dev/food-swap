import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { Animated } from "react-native";

import { FavoriteCount } from "@/components/FavoriteCount";

describe("FavoriteCount", () => {
	const flash = jest.spyOn(Animated, "sequence");

	beforeEach(() => {
		flash.mockClear();
	});

	it("shows the number on cards and the sentence on the detail screen", async () => {
		await render(<FavoriteCount count={3} />);
		expect(screen.getByLabelText("Von 3 Personen gemerkt")).toBeOnTheScreen();
		expect(screen.getByText("3")).toBeOnTheScreen();

		await render(<FavoriteCount count={3} large />);
		expect(screen.getByText("Von 3 Personen gemerkt")).toBeOnTheScreen();
	});

	it("flashes only when the number goes up while it's shown", async () => {
		await render(<FavoriteCount count={3} />);
		expect(flash).not.toHaveBeenCalled();

		await screen.rerender(<FavoriteCount count={2} />);
		expect(flash).not.toHaveBeenCalled();

		await screen.rerender(<FavoriteCount count={3} />);
		expect(flash).toHaveBeenCalledTimes(1);
	});
});

import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { focusManager } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useIsFocused } from "expo-router";
import { FlatList, type HostInstance, View } from "react-native";

import Carousel from "@/components/Carousel";

jest.mock("expo-router", () => ({ useIsFocused: jest.fn() }));
// Reanimated's own mock doesn't load without the native worklets
jest.mock("react-native-reanimated", () => ({ useReducedMotion: () => false }));

const scrollToOffset = jest.spyOn(FlatList.prototype, "scrollToOffset");
// In tests, View is a class whose native methods do nothing
const { prototype: viewMethods } = View as unknown as { prototype: HostInstance };
const measureInWindow = jest.spyOn(viewMethods, "measureInWindow");

// Where the carousel is on the screen, from the top
function placeAt(y: number) {
	measureInWindow.mockImplementation((callback) => callback(0, y, 400, 300));
}

async function renderCarousel() {
	await render(<Carousel />);
	await fireEvent(screen.getByTestId("carousel"), "layout", {
		nativeEvent: { layout: { width: 400 } },
	});
}

const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));

beforeEach(() => {
	jest.useFakeTimers();
	scrollToOffset.mockReset();
	jest.mocked(useIsFocused).mockReturnValue(true);
	focusManager.setFocused(true);
	placeAt(100);
});

afterEach(() => {
	jest.useRealTimers();
});

describe("Carousel", () => {
	it("moves on to the next slide after 10 seconds", async () => {
		await renderCarousel();

		await wait(9_000);
		expect(scrollToOffset).not.toHaveBeenCalled();

		await wait(1_000);
		expect(scrollToOffset).toHaveBeenCalledTimes(1);
	});

	it("stays on its slide behind another tab or screen", async () => {
		jest.mocked(useIsFocused).mockReturnValue(false);
		await renderCarousel();

		await wait(30_000);

		expect(scrollToOffset).not.toHaveBeenCalled();
	});

	it("starts a fresh 10 seconds when the app comes back from the background", async () => {
		await renderCarousel();
		await wait(9_000);

		await act(async () => focusManager.setFocused(false));
		await wait(30_000);
		await act(async () => focusManager.setFocused(true));
		await wait(9_000);
		expect(scrollToOffset).not.toHaveBeenCalled();

		await wait(1_000);
		expect(scrollToOffset).toHaveBeenCalledTimes(1);
	});

	it("stays on its slide while scrolled out of view, then moves on again", async () => {
		placeAt(-400);
		await renderCarousel();
		await wait(20_000);
		expect(scrollToOffset).not.toHaveBeenCalled();

		placeAt(100);
		await wait(10_000);

		expect(scrollToOffset).toHaveBeenCalledTimes(1);
	});

	it("stops after a swipe by hand", async () => {
		await renderCarousel();
		await fireEvent(screen.getByTestId("carousel"), "scrollBeginDrag");

		await wait(30_000);

		expect(scrollToOffset).not.toHaveBeenCalled();
	});
});

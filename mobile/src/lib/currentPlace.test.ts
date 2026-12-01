import type { Place } from "@food-swap/shared/types";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
	getCurrentPositionAsync,
	type LocationObject,
	type LocationPermissionResponse,
	requestForegroundPermissionsAsync,
} from "expo-location";

import { findNearestPlace } from "@/api/places";
import { findCurrentPlace } from "@/lib/currentPlace";

jest.mock("expo-location", () => ({
	Accuracy: { Balanced: 3 },
	getCurrentPositionAsync: jest.fn(),
	requestForegroundPermissionsAsync: jest.fn(),
}));
jest.mock("@/api/places", () => ({ findNearestPlace: jest.fn() }));

const PLACE = { id: "place-1", name: "Hamburg", postalCode: "20095" } as Place;

function setPermission(granted: boolean, canAskAgain = true) {
	jest.mocked(requestForegroundPermissionsAsync).mockResolvedValue({
		granted,
		canAskAgain,
	} as LocationPermissionResponse);
}

function setPosition(latitude: number, longitude: number) {
	jest.mocked(getCurrentPositionAsync).mockResolvedValue({
		coords: { latitude, longitude },
	} as LocationObject);
}

beforeEach(() => {
	jest.resetAllMocks();
});

afterEach(() => {
	jest.useRealTimers();
});

describe("findCurrentPlace", () => {
	// Only the rounded position (~100 m) is sent
	it("finds the nearest place for the rounded position", async () => {
		setPermission(true);
		setPosition(53.551086, 9.993682);
		jest.mocked(findNearestPlace).mockResolvedValue(PLACE);

		await expect(findCurrentPlace()).resolves.toEqual({ place: PLACE });
		expect(findNearestPlace).toHaveBeenCalledWith(53.551, 9.994);
	});

	// Denied once on Android: the next tap asks again
	it("fails when access was denied", async () => {
		setPermission(false);

		await expect(findCurrentPlace()).resolves.toEqual({ error: "failed" });
		expect(getCurrentPositionAsync).not.toHaveBeenCalled();
	});

	// Only the system settings can allow it now
	it("is blocked when access was denied for good", async () => {
		setPermission(false, false);

		await expect(findCurrentPlace()).resolves.toEqual({ error: "blocked" });
	});

	it("fails when the position takes too long", async () => {
		jest.useFakeTimers();
		setPermission(true);
		jest.mocked(getCurrentPositionAsync).mockReturnValue(new Promise(() => {}));

		const result = findCurrentPlace();
		await jest.advanceTimersByTimeAsync(15000);

		await expect(result).resolves.toEqual({ error: "failed" });
		expect(findNearestPlace).not.toHaveBeenCalled();
	});

	it("fails when the backend can't find a place", async () => {
		setPermission(true);
		setPosition(53.55, 9.99);
		jest.mocked(findNearestPlace).mockRejectedValue(new Error("Request failed"));

		await expect(findCurrentPlace()).resolves.toEqual({ error: "failed" });
	});
});

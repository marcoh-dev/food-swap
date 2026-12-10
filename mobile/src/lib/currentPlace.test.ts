import type { Place } from "@food-swap/shared/types";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
	getCurrentPositionAsync,
	type LocationObject,
	type LocationPermissionResponse,
	requestForegroundPermissionsAsync,
} from "expo-location";

import { findNearestPlace } from "@/api/places";
import { findCurrentPlace, getCurrentCoords } from "@/lib/currentPlace";

jest.mock("expo-location", () => ({
	Accuracy: { High: 4 },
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

describe("getCurrentCoords", () => {
	// For the map: the exact position, only on the device
	it("gives the position without rounding it or sending it", async () => {
		setPermission(true);
		setPosition(53.551086, 9.993682);

		await expect(getCurrentCoords()).resolves.toEqual({
			coords: { latitude: 53.551086, longitude: 9.993682 },
		});
		expect(findNearestPlace).not.toHaveBeenCalled();
	});

	it("fails when access was denied", async () => {
		setPermission(false);

		await expect(getCurrentCoords()).resolves.toEqual({ error: "failed" });
		expect(getCurrentPositionAsync).not.toHaveBeenCalled();
	});

	it("is blocked when access was denied for good", async () => {
		setPermission(false, false);

		await expect(getCurrentCoords()).resolves.toEqual({ error: "blocked" });
	});

	it("fails when the position takes too long", async () => {
		jest.useFakeTimers();
		setPermission(true);
		jest.mocked(getCurrentPositionAsync).mockReturnValue(new Promise(() => {}));

		const result = getCurrentCoords();
		await jest.advanceTimersByTimeAsync(15000);

		await expect(result).resolves.toEqual({ error: "failed" });
	});

	// E.g. location services switched off on the device
	it("fails when the position can't be found", async () => {
		setPermission(true);
		jest.mocked(getCurrentPositionAsync).mockRejectedValue(new Error("Location unavailable"));

		await expect(getCurrentCoords()).resolves.toEqual({ error: "failed" });
	});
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

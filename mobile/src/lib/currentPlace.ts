import { roundCoordinate } from "@food-swap/shared/places";
import type { Place } from "@food-swap/shared/types";
import {
	Accuracy,
	getCurrentPositionAsync,
	requestForegroundPermissionsAsync,
} from "expo-location";

import { findNearestPlace } from "@/api/places";

const POSITION_TIMEOUT_MS = 15000;

/** `blocked`: location access was denied and the app can't ask again, only the system settings can. */
export type LocationError = "blocked" | "failed";

type Coords = { latitude: number; longitude: number };

type CurrentCoordsResult = { coords: Coords } | { error: LocationError };

type CurrentPlaceResult = { place: Place } | { error: LocationError };

/**
 * The device's position, once. Asks for location access while the app is in use; the position
 * stays on the device.
 */
export async function getCurrentCoords(): Promise<CurrentCoordsResult> {
	try {
		const { granted, canAskAgain } = await requestForegroundPermissionsAsync();
		if (!granted) return { error: canAskAgain ? "failed" : "blocked" };

		// Balanced took ~26 s on Android without a recent position, High a few seconds
		const { coords } = await withTimeout(getCurrentPositionAsync({ accuracy: Accuracy.High }));
		return { coords };
	} catch {
		return { error: "failed" };
	}
}

/**
 * The place nearest to the device. Sends the position rounded to ~100 m; the position isn't
 * stored.
 */
export async function findCurrentPlace(): Promise<CurrentPlaceResult> {
	const result = await getCurrentCoords();
	if ("error" in result) return result;

	try {
		const place = await findNearestPlace(
			roundCoordinate(result.coords.latitude),
			roundCoordinate(result.coords.longitude),
		);
		return { place };
	} catch {
		return { error: "failed" };
	}
}

// getCurrentPositionAsync has no timeout of its own and can take long without a signal
function withTimeout<T>(promise: Promise<T>) {
	let timeout: ReturnType<typeof setTimeout> | undefined;
	const timedOut = new Promise<never>((_, reject) => {
		timeout = setTimeout(() => reject(new Error("Location timed out")), POSITION_TIMEOUT_MS);
	});

	return Promise.race([promise, timedOut]).finally(() => clearTimeout(timeout));
}

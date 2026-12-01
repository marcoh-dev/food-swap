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

type CurrentPlaceResult = { place: Place } | { error: LocationError };

/**
 * The place nearest to the device. Asks for location access while the app is in use, gets the
 * position once and sends it rounded to ~100 m; the position isn't stored.
 */
export async function findCurrentPlace(): Promise<CurrentPlaceResult> {
	try {
		const { granted, canAskAgain } = await requestForegroundPermissionsAsync();
		if (!granted) return { error: canAskAgain ? "failed" : "blocked" };

		// Balanced took ~26 s on Android without a recent position, High a few seconds; the
		// position is rounded to ~100 m anyway
		const { coords } = await withTimeout(getCurrentPositionAsync({ accuracy: Accuracy.High }));
		const place = await findNearestPlace(
			roundCoordinate(coords.latitude),
			roundCoordinate(coords.longitude),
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

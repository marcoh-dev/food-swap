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
export type CurrentPlaceResult = { place: Place } | { error: "blocked" | "failed" };

/**
 * The place nearest to the device. Asks for location access while the app is in use, gets the
 * position once and sends it rounded to ~100 m; the position isn't stored.
 */
export async function findCurrentPlace(): Promise<CurrentPlaceResult> {
	try {
		const { granted, canAskAgain } = await requestForegroundPermissionsAsync();
		if (!granted) return { error: canAskAgain ? "failed" : "blocked" };

		const { coords } = await withTimeout(
			getCurrentPositionAsync({ accuracy: Accuracy.Balanced }),
		);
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

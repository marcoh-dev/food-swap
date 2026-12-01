import type { Place } from "@food-swap/shared/types";
import { useRef, useState } from "react";

import { findCurrentPlace, type LocationError } from "@/lib/currentPlace";

/** "Aktuellen Standort verwenden": finds the nearest place and passes it to `onFound`. */
export function useCurrentPlace(onFound: (place: Place) => void) {
	// Each tap is an attempt; `reset` ends the current one, so its late result is ignored
	const attemptRef = useRef(0);
	const [isLocating, setIsLocating] = useState(false);
	const [error, setError] = useState<LocationError | null>(null);

	async function locate() {
		const attempt = attemptRef.current + 1;
		attemptRef.current = attempt;
		setIsLocating(true);
		setError(null);

		const result = await findCurrentPlace();
		if (attemptRef.current !== attempt) return;

		setIsLocating(false);
		if ("place" in result) onFound(result.place);
		else setError(result.error);
	}

	/** Stops locating and hides the error, e.g. when the user types a place instead. */
	function reset() {
		attemptRef.current += 1;
		setIsLocating(false);
		setError(null);
	}

	return { locate, reset, isLocating, error };
}

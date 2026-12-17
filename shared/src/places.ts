import { t } from "./i18n.ts";
import type { Place } from "./types/index.ts";

/** A place as "PLZ Ort" (e.g. "22765 Hamburg"), or just the name without a postal code. */
export function formatPlace(place: Pick<Place, "postalCode" | "name">) {
	return place.postalCode ? `${place.postalCode} ${place.name}` : place.name;
}

/** The distance to a searched place, e.g. "≈ 8 km entfernt". */
export function formatDistance(km: number) {
	return km < 1 ? t("places.distanceUnderOne") : t("places.distance", { km: Math.round(km) });
}

const COORDINATE_DECIMALS = 3;

/** Rounds a coordinate to 3 decimals (~100 m), so the exact position isn't sent to the backend. */
export function roundCoordinate(value: number) {
	const factor = 10 ** COORDINATE_DECIMALS;
	return Math.round(value * factor) / factor;
}

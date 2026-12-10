import { t } from "./i18n.ts";

/** Radius steps around a searched place, in km; the backend accepts only these. */
export const RADIUS_OPTIONS_KM = [5, 10, 20, 50];

/** The steps of the radius slider: first the place's whole area (no radius), then the radii. */
export const RADIUS_STEPS = [undefined, ...RADIUS_OPTIONS_KM];

/** The radius from a search parameter, or undefined if it isn't one of the steps. */
export function parseRadius(value: string | undefined): number | undefined {
	const radius = Number(value);
	return RADIUS_OPTIONS_KM.includes(radius) ? radius : undefined;
}

/** Label of a radius step, e.g. "+5 km". */
export function radiusLabel(radius: number | undefined): string {
	return radius ? t("places.radius", { radius }) : t("places.wholeArea");
}

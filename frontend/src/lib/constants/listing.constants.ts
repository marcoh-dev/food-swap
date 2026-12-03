export const RADIUS_OPTIONS_KM = [5, 10, 20, 50];

export function parseRadius(value: string | undefined): number | undefined {
	const radius = Number(value);
	return RADIUS_OPTIONS_KM.includes(radius) ? radius : undefined;
}

export const SEARCH_FORM_ID = "listing-search";

export const LISTING_VIEW_CLASSES: Record<"grid" | "list", string> = {
	grid: "grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4",
	list: "grid auto-rows-fr gap-3 max-sm:-mx-3 sm:gap-6 lg:grid-cols-2",
};

import type { SortOption } from "./types/index.ts";

export const SORT_LABELS: Record<SortOption, string> = {
	newest: "Neueste zuerst",
	endingSoon: "Endet bald",
	nearest: "Entfernung",
};

/** All sort options, e.g. for checking a query parameter; "nearest" needs a place. */
export const SORT_OPTIONS = Object.keys(SORT_LABELS) as SortOption[];

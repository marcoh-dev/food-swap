import type { SortOption } from "./types/index.ts";

/** Menu label of each sort option, e.g. endingSoon → "Endet bald". */
export const SORT_LABELS: Record<SortOption, string> = {
	newest: "Neueste zuerst",
	endingSoon: "Endet bald",
	nearest: "Entfernung",
};

/** All sort options; "nearest" needs a place to measure the distance from. */
export const SORT_OPTIONS = Object.keys(SORT_LABELS) as SortOption[];

/** The sort options of a list: "nearest" only when there's a place. */
export function sortOptions(hasPlace: boolean): SortOption[] {
	return hasPlace ? SORT_OPTIONS : SORT_OPTIONS.filter((option) => option !== "nearest");
}

/** The sort from a search or route parameter: one of the list's options, otherwise "newest". */
export function parseSort(value: string | string[] | undefined, hasPlace: boolean): SortOption {
	return sortOptions(hasPlace).find((option) => option === value) ?? "newest";
}

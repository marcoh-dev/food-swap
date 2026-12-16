import type { SortOption } from "@food-swap/shared/types";

export type ListingOrigin = "listings" | "profile" | "favorites";

export type GetListingsOptions = {
	page?: number;
	sort?: SortOption;
	term?: string;
	place?: string;
	radius?: number;
	category?: string;
	tags?: string;
};

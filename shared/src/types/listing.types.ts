import type { Category } from "./category.types.ts";
import type { PaginationMetaResponse } from "./pagination.types.ts";
import type { Place } from "./place.types.ts";
import type { Tag } from "./tag.types.ts";
import type { User } from "./user.types.ts";

export type ListingResponse = {
	id: string;
	title: string;
	description: string;
	/** In order, the cover first; empty if the listing has no photos. */
	images: ListingImage[];
	place: Place;
	distance?: number;
	type: ListingType;
	status: ListingStatus;
	owner: User;
	category: Category;
	tags: Tag[];
	/** How many users saved it to their Favoriten. */
	favoriteCount: number;
	createdAt: string;
	endDate: string;
	updatedAt: string;
};

export type ListingImage = {
	id: string;
	url: string;
};

export type NewListing = {
	title: string;
	description: string;
	placeId: string;
	place?: Place;
	type: ListingType;
	categoryId?: string | null;
	tagIds?: string[];
	endDate?: string;
};

export type PaginatedListingsResponse = {
	data: ListingResponse[];
	meta: PaginationMetaResponse;
};

type ListingType = "swap" | "giveaway";

export type SortOption = "newest" | "endingSoon" | "nearest";

export type ListingStatus = "pending" | "active" | "reserved" | "deactivated";

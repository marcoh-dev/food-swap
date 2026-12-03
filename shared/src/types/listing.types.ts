import type { Category } from "./category.types.ts";
import type { PaginationMetaResponse } from "./pagination.types.ts";
import type { Place } from "./place.types.ts";
import type { Tag } from "./tag.types.ts";
import type { User } from "./user.types.ts";

export type ListingResponse = {
	id: string;
	title: string;
	description: string;
	image?: string;
	place: Place;
	distance?: number;
	type: ListingType;
	status: ListingStatus;
	owner: User;
	category: Category;
	tags: Tag[];
	createdAt: string;
	endDate: string;
	updatedAt: string;
};

export type NewListing = {
	title: string;
	description: string;
	image?: string;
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

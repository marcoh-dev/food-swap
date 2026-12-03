import { sortOptions } from "@food-swap/shared/sorting";
import type { SortOption } from "@food-swap/shared/types";
import { Type } from "class-transformer";
import { IsEnum, IsIn, IsInt, IsOptional, Max, Min } from "class-validator";

import { ListingType } from "../../listings/entities/listing.entity.ts";

export class PaginationQueryDto {
	@IsOptional()
	@IsInt()
	@Min(1)
	@Type(() => Number)
	page: number = 1;

	@IsOptional()
	@IsInt()
	@Min(1)
	@Max(100)
	@Type(() => Number)
	limit: number = 20;

	@IsOptional()
	@IsEnum(ListingType)
	type?: ListingType;

	// A user's listings have no place to sort by distance from
	@IsOptional()
	@IsIn(sortOptions(false))
	sort?: Exclude<SortOption, "nearest">;
}

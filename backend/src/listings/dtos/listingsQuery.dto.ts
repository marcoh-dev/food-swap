import { RADIUS_OPTIONS_KM } from "@food-swap/shared/radius";
import { SEARCH_TERM_MAX_LENGTH } from "@food-swap/shared/schemas/listing";
import { SORT_OPTIONS } from "@food-swap/shared/sorting";
import type { SortOption } from "@food-swap/shared/types";
import { OmitType } from "@nestjs/mapped-types";
import { Transform, Type } from "class-transformer";
import { IsIn, IsOptional, IsString, Matches, MaxLength } from "class-validator";

import { PaginationQueryDto } from "../../common/dtos/paginationQuery.dto.ts";
import { toSlugArray } from "../../common/utils/trim-string.ts";

export class ListingsQueryDto extends OmitType(PaginationQueryDto, ["sort"] as const) {
	@IsOptional()
	@IsIn(SORT_OPTIONS)
	sort?: SortOption;

	@IsOptional()
	@IsString()
	@MaxLength(SEARCH_TERM_MAX_LENGTH)
	term?: string;

	@IsOptional()
	@IsString()
	@MaxLength(200)
	@Matches(/^[a-z0-9-]+$/)
	place?: string;

	@IsOptional()
	@Type(() => Number)
	@IsIn(RADIUS_OPTIONS_KM)
	radius?: number;

	@IsOptional()
	@IsString()
	category?: string;

	@IsOptional()
	@Transform(({ value }) => toSlugArray(value))
	@IsString({ each: true })
	tags?: string[];
}

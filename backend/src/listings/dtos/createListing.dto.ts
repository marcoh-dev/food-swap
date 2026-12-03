import {
	DESCRIPTION_MAX_LENGTH,
	IMAGE_URL_MAX_LENGTH,
	TITLE_MAX_LENGTH,
} from "@food-swap/shared/schemas/listing";
import { Transform } from "class-transformer";
import {
	ArrayUnique,
	IsArray,
	IsEnum,
	IsNotEmpty,
	IsOptional,
	IsString,
	IsUUID,
	Matches,
	MaxLength,
} from "class-validator";

import { trimString } from "../../common/utils/trim-string.ts";
import { ListingType } from "../entities/listing.entity.ts";

export class CreateListingDto {
	@IsString()
	@IsNotEmpty()
	@MaxLength(TITLE_MAX_LENGTH)
	@Transform(trimString)
	title!: string;

	@IsString()
	@IsNotEmpty()
	@MaxLength(DESCRIPTION_MAX_LENGTH)
	@Transform(trimString)
	description!: string;

	@IsOptional()
	@IsString()
	@MaxLength(IMAGE_URL_MAX_LENGTH)
	@Transform(trimString)
	image?: string;

	@IsUUID()
	placeId!: string;

	@IsEnum(ListingType)
	type!: ListingType;

	@IsOptional()
	@IsUUID()
	categoryId?: string;

	@IsOptional()
	@IsArray()
	@ArrayUnique()
	@IsUUID("all", { each: true })
	tagIds?: string[];

	// The last day of the listing ("YYYY-MM-DD"), it ends at 23:59 Berlin time.
	@IsOptional()
	@IsString()
	@Matches(/^\d{4}-\d{2}-\d{2}$/, {
		message: "endDate must be a date in the format YYYY-MM-DD",
	})
	endDate?: string;
}

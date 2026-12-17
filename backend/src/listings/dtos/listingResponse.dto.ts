import { Expose, Type } from "class-transformer";

import { ListingImageResponseDto } from "./listingImageResponse.dto.ts";
import { CategoryResponseDto } from "../../categories/dtos/categoryResponse.dto.ts";
import { PlaceResponseDto } from "../../places/dtos/placeResponse.dto.ts";
import { TagResponseDto } from "../../tags/dtos/tagResponse.dto.ts";
import { UserResponseDto } from "../../users/dtos/userResponse.dto.ts";
import { ListingStatus, ListingType } from "../entities/listing.entity.ts";

export class ListingResponseDto {
	@Expose()
	id!: string;

	@Expose()
	title!: string;

	@Expose()
	description!: string;

	@Expose()
	@Type(() => ListingImageResponseDto)
	images!: ListingImageResponseDto[];

	@Expose()
	@Type(() => PlaceResponseDto)
	place!: PlaceResponseDto;

	@Expose()
	distance?: number;

	@Expose()
	type!: ListingType;

	@Expose()
	status!: ListingStatus;

	@Expose()
	@Type(() => UserResponseDto)
	owner!: UserResponseDto;

	@Expose()
	@Type(() => CategoryResponseDto)
	category!: CategoryResponseDto | null;

	@Expose()
	@Type(() => TagResponseDto)
	tags!: TagResponseDto[];

	@Expose()
	favoriteCount!: number;

	@Expose()
	@Type(() => Date)
	createdAt!: Date;

	@Expose()
	@Type(() => Date)
	endDate!: Date;
}

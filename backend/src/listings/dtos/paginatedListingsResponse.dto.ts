import { Expose, Type } from "class-transformer";

import { ListingResponseDto } from "./listingResponse.dto.ts";
import { PaginationMetaResponseDto } from "../../common/dtos/paginationMetaResponse.dto.ts";

export class PaginatedListingsResponseDto {
	@Expose()
	@Type(() => ListingResponseDto)
	data!: ListingResponseDto[];

	@Expose()
	@Type(() => PaginationMetaResponseDto)
	meta!: PaginationMetaResponseDto;
}

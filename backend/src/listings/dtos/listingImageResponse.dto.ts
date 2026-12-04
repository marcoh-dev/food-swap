import { Expose } from "class-transformer";

export class ListingImageResponseDto {
	@Expose()
	id!: string;

	@Expose()
	url!: string;
}

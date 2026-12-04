import { Expose, Transform } from "class-transformer";

import type { ListingImage } from "../entities/listingImage.entity.ts";

export class ListingImageResponseDto {
	@Expose()
	id!: string;

	/** The image hosted elsewhere, or the uploaded photo's path on this server. */
	@Expose()
	@Transform(({ obj }: { obj: ListingImage }) => obj.url ?? `/images/${obj.id}`)
	url!: string;
}

import { LISTING_IMAGES_MAX } from "@food-swap/shared/schemas/listing";
import { ArrayMaxSize, ArrayUnique, IsArray, IsUUID } from "class-validator";

export class ReorderListingImagesDto {
	/** All of the listing's image IDs in the new order; the first is the cover. */
	@IsArray()
	@ArrayMaxSize(LISTING_IMAGES_MAX)
	@ArrayUnique()
	@IsUUID("all", { each: true })
	imageIds!: string[];
}

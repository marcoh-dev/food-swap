import { Controller, Get, Header, Param, ParseUUIDPipe, StreamableFile } from "@nestjs/common";

import { ListingImagesService } from "./listingImages.service.ts";
import { Public } from "../common/decorators/public.decorator.ts";

@Controller()
export class ListingImagesController {
	constructor(private readonly listingImagesService: ListingImagesService) {}

	// A photo never changes (a new one gets a new ID), so browsers and the app may keep it for good
	@Public()
	@Get("images/:id")
	@Header("Cache-Control", "public, max-age=31536000, immutable")
	@Header("X-Content-Type-Options", "nosniff")
	async findOne(@Param("id", ParseUUIDPipe) id: string) {
		const { data, contentType } = await this.listingImagesService.findUploaded(id);
		return new StreamableFile(data, { type: contentType });
	}
}

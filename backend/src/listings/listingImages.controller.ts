import { LISTING_IMAGE_MAX_BYTES } from "@food-swap/shared/schemas/listing";
import {
	BadRequestException,
	Body,
	Controller,
	Delete,
	Get,
	Header,
	HttpCode,
	HttpStatus,
	Param,
	ParseUUIDPipe,
	Post,
	Put,
	Request,
	SerializeOptions,
	StreamableFile,
	UploadedFile,
	UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";

import { ListingImageResponseDto } from "./dtos/listingImageResponse.dto.ts";
import { ReorderListingImagesDto } from "./dtos/reorderListingImages.dto.ts";
import { ListingImagesService } from "./listingImages.service.ts";
import type { AuthenticatedRequest } from "../auth/login.types.ts";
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

	// One photo per request in the field "image"; larger files are cut off with 413
	@Post("listings/:id/images")
	@UseInterceptors(FileInterceptor("image", { limits: { fileSize: LISTING_IMAGE_MAX_BYTES } }))
	@SerializeOptions({ type: ListingImageResponseDto })
	upload(
		@Param("id", ParseUUIDPipe) id: string,
		@UploadedFile() file: Express.Multer.File | undefined,
		@Request() req: AuthenticatedRequest,
	) {
		if (!file) {
			throw new BadRequestException('The photo is missing (field "image").');
		}

		return this.listingImagesService.upload(id, file.buffer, req.user);
	}

	@Put("listings/:id/images/order")
	@HttpCode(HttpStatus.NO_CONTENT)
	reorder(
		@Param("id", ParseUUIDPipe) id: string,
		@Body() dto: ReorderListingImagesDto,
		@Request() req: AuthenticatedRequest,
	) {
		return this.listingImagesService.reorder(id, dto.imageIds, req.user);
	}

	@Delete("listings/:id/images/:imageId")
	@HttpCode(HttpStatus.NO_CONTENT)
	remove(
		@Param("id", ParseUUIDPipe) id: string,
		@Param("imageId", ParseUUIDPipe) imageId: string,
		@Request() req: AuthenticatedRequest,
	) {
		return this.listingImagesService.remove(id, imageId, req.user);
	}
}

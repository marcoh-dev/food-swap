import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

import { ListingImage } from "./entities/listingImage.entity.ts";

@Injectable()
export class ListingImagesService {
	constructor(
		@InjectRepository(ListingImage)
		private readonly images: Repository<ListingImage>,
	) {}

	/** An uploaded photo with its bytes; images hosted elsewhere aren't served here. */
	async findUploaded(id: string): Promise<{ data: Buffer; contentType: string }> {
		const image = await this.images.findOne({
			where: { id },
			select: { id: true, data: true, contentType: true },
		});

		if (!image?.data || !image.contentType) {
			throw new NotFoundException(`Image with ID ${id} not found.`);
		}

		return { data: image.data, contentType: image.contentType };
	}
}

import { LISTING_IMAGES_MAX } from "@food-swap/shared/schemas/listing";
import {
	BadRequestException,
	ConflictException,
	Injectable,
	NotFoundException,
	UnsupportedMediaTypeException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

import { ListingImage } from "./entities/listingImage.entity.ts";
import { ListingsService } from "./listings.service.ts";
import { detectImageType } from "../common/utils/detect-image-type.ts";
import { User } from "../users/entities/user.entity.ts";

@Injectable()
export class ListingImagesService {
	constructor(
		@InjectRepository(ListingImage)
		private readonly images: Repository<ListingImage>,
		private readonly listingsService: ListingsService,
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

	/** Adds the photo after the listing's other images. */
	async upload(listingId: string, data: Buffer, currentUser: User): Promise<ListingImage> {
		await this.listingsService.findOwn(listingId, currentUser);

		const contentType = detectImageType(data);
		if (!contentType) {
			throw new UnsupportedMediaTypeException("Only JPEG, PNG and WebP images are allowed.");
		}

		if ((await this.images.count({ where: { listingId } })) >= LISTING_IMAGES_MAX) {
			throw new ConflictException(`A listing can have at most ${LISTING_IMAGES_MAX} images.`);
		}

		const lastPosition = await this.images.maximum("position", { listingId });
		return this.images.save(
			this.images.create({
				listingId,
				position: (lastPosition ?? -1) + 1,
				data,
				contentType,
			}),
		);
	}

	/** Saves a new order; `imageIds` must hold exactly the listing's images. */
	async reorder(listingId: string, imageIds: string[], currentUser: User): Promise<void> {
		await this.listingsService.findOwn(listingId, currentUser);

		const current = await this.images.find({ where: { listingId }, select: { id: true } });
		const isSameSet =
			current.length === imageIds.length &&
			current.every((image) => imageIds.includes(image.id));
		if (!isSameSet) {
			throw new BadRequestException("The order must contain exactly the listing's images.");
		}

		await this.images.manager.transaction(async (manager) => {
			for (const [position, id] of imageIds.entries()) {
				await manager.update(ListingImage, { id, listingId }, { position });
			}
		});
	}

	/** Removes an uploaded photo or an image hosted elsewhere. */
	async remove(listingId: string, imageId: string, currentUser: User): Promise<void> {
		await this.listingsService.findOwn(listingId, currentUser);

		const result = await this.images.delete({ id: imageId, listingId });
		if ((result.affected ?? 0) < 1) {
			throw new NotFoundException(`Image with ID ${imageId} not found in this listing.`);
		}
	}
}

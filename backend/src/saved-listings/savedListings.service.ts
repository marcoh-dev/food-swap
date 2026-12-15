import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

import { SavedListing } from "./entities/savedListing.entity.ts";
import { PaginationMetaResponseDto } from "../common/dtos/paginationMetaResponse.dto.ts";
import { PaginationQueryDto } from "../common/dtos/paginationQuery.dto.ts";
import { Listing, ListingStatus } from "../listings/entities/listing.entity.ts";
import { ListingsService } from "../listings/listings.service.ts";
import { User } from "../users/entities/user.entity.ts";

@Injectable()
export class SavedListingsService {
	constructor(
		@InjectRepository(SavedListing)
		private readonly savedListings: Repository<SavedListing>,
		@InjectRepository(Listing)
		private readonly listings: Repository<Listing>,
		private readonly listingsService: ListingsService,
	) {}

	/**
	 * The user's saved listings. Other users' deactivated or pending listings are left out until
	 * they're active again; expired ones stay until the cleanup deletes them. "newest" means newest
	 * saved; "endingSoon" puts expired listings last.
	 */
	async findAll(
		query: PaginationQueryDto,
		currentUser: User,
	): Promise<{ data: Listing[]; meta: PaginationMetaResponseDto }> {
		const { page, limit, type, sort } = query;

		const builder = this.savedListings
			.createQueryBuilder("saved")
			.innerJoin("saved.listing", "listing")
			.select("saved.listingId", "id")
			.where("saved.userId = :userId", { userId: currentUser.id })
			.andWhere("listing.status IN (:...statuses)", {
				statuses: [ListingStatus.ACTIVE, ListingStatus.RESERVED],
			});

		if (type) builder.andWhere("listing.type = :type", { type });

		if (sort === "endingSoon") {
			builder
				.addSelect(`"listing"."endDate" <= :now`, "expired")
				.setParameter("now", new Date())
				.orderBy("expired", "ASC")
				.addOrderBy("listing.endDate", "ASC");
		}

		builder
			.addOrderBy("saved.createdAt", "DESC")
			.offset((page - 1) * limit)
			.limit(limit);

		const [rows, total] = await Promise.all([
			builder.getRawMany<{ id: string }>(),
			builder.getCount(),
		]);

		return {
			data: await this.listingsService.findInOrder(rows.map((row) => row.id)),
			meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
		};
	}

	/** The IDs of all listings the user saved, to mark them in any list. */
	async findIds(currentUser: User): Promise<string[]> {
		const saved = await this.savedListings.find({
			select: { listingId: true },
			where: { userId: currentUser.id },
		});
		return saved.map((entry) => entry.listingId);
	}

	/** Saves a listing; saving it again changes nothing. Own listings can't be saved. */
	async save(listingId: string, currentUser: User): Promise<void> {
		const listing = await this.listings.findOne({
			where: { id: listingId },
			relations: { owner: true },
		});
		if (!listing) {
			throw new NotFoundException(`Listing with ID ${listingId} not found.`);
		}
		if (listing.owner.id === currentUser.id) {
			throw new BadRequestException("You can't save your own listing.");
		}

		await this.savedListings
			.createQueryBuilder()
			.insert()
			.values({ userId: currentUser.id, listingId })
			.orIgnore()
			.execute();
	}

	/** Unsaves a listing; also fine when it wasn't saved. */
	async remove(listingId: string, currentUser: User): Promise<void> {
		await this.savedListings.delete({ userId: currentUser.id, listingId });
	}
}

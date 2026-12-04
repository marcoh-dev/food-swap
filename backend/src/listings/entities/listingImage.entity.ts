import {
	Column,
	CreateDateColumn,
	Entity,
	Index,
	JoinColumn,
	ManyToOne,
	PrimaryGeneratedColumn,
} from "typeorm";
import type { Relation } from "typeorm";

import { Listing } from "./listing.entity.ts";

/** A photo of a listing; deleted with the listing. The first by `position` is the cover. */
@Entity("listing_images")
export class ListingImage {
	@PrimaryGeneratedColumn("uuid")
	id!: string;

	@Index("IDX_listing_images_listing_id")
	@Column({ name: "listing_id" })
	listingId!: string;

	@ManyToOne(() => Listing, (listing) => listing.images, {
		nullable: false,
		onDelete: "CASCADE",
	})
	@JoinColumn({
		name: "listing_id",
		foreignKeyConstraintName: "FK_listing_images_listing_id",
	})
	listing!: Relation<Listing>;

	@Column({ type: "integer" })
	position!: number;

	/** An image hosted elsewhere, e.g. the Pexels photos of the mock data. */
	@Column({ type: "varchar", length: 500 })
	url!: string;

	@CreateDateColumn({ type: "timestamptz" })
	createdAt!: Date;
}

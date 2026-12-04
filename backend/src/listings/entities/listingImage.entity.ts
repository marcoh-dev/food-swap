import {
	Check,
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

/**
 * A photo of a listing; deleted with the listing. The first by `position` is the cover. Either an
 * uploaded photo (`data` + `contentType`, served by `GET /images/:id`) or an image hosted elsewhere.
 */
@Entity("listing_images")
@Check(
	"CHK_listing_images_url_or_data",
	`("url" IS NOT NULL AND "data" IS NULL AND "contentType" IS NULL) OR ("url" IS NULL AND "data" IS NOT NULL AND "contentType" IS NOT NULL)`,
)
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
	@Column({ type: "varchar", length: 500, nullable: true })
	url!: string | null;

	// Only loaded when the photo itself is requested, never with the listing
	@Column({ type: "bytea", nullable: true, select: false })
	data!: Buffer | null;

	@Column({ type: "varchar", length: 20, nullable: true })
	contentType!: string | null;

	@CreateDateColumn({ type: "timestamptz" })
	createdAt!: Date;
}

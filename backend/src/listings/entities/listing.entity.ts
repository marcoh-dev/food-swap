import {
	AfterLoad,
	Column,
	Entity,
	Index,
	JoinColumn,
	JoinTable,
	ManyToMany,
	ManyToOne,
	OneToMany,
	PrimaryGeneratedColumn,
	UpdateDateColumn,
	VirtualColumn,
} from "typeorm";
import type { Relation } from "typeorm";

import { ListingImage } from "./listingImage.entity.ts";
import { Category } from "../../categories/entities/category.entity.ts";
import { Place } from "../../places/entities/place.entity.ts";
import { Tag } from "../../tags/entities/tag.entity.ts";
import { User } from "../../users/entities/user.entity.ts";

export enum ListingType {
	SWAP = "swap",
	GIVEAWAY = "giveaway",
}

export enum ListingStatus {
	PENDING = "pending",
	ACTIVE = "active",
	DEACTIVATED = "deactivated",
	RESERVED = "reserved",
}

@Entity("listings")
export class Listing {
	@PrimaryGeneratedColumn("uuid")
	id!: string;

	@Column()
	title!: string;

	@Column()
	description!: string;

	@OneToMany(() => ListingImage, (image) => image.listing)
	images!: Relation<ListingImage[]>;

	@Index("IDX_listings_place_id")
	@Column({ name: "place_id" })
	placeId!: string;

	@ManyToOne(() => Place, { nullable: false, onDelete: "RESTRICT" })
	@JoinColumn({
		name: "place_id",
		foreignKeyConstraintName: "FK_listings_place_id",
	})
	place!: Relation<Place>;

	@Column({
		type: "enum",
		enum: ListingType,
	})
	type!: ListingType;

	@Column({
		type: "enum",
		enum: ListingStatus,
		default: ListingStatus.ACTIVE,
	})
	status!: ListingStatus;

	@ManyToOne(() => User, (user) => user.listings, {
		nullable: false,
		onDelete: "CASCADE",
	})
	owner!: Relation<User>;

	@Column({ name: "category_id", nullable: true })
	categoryId!: string | null;

	@ManyToOne(() => Category, (category) => category.listings, {
		nullable: true,
		onDelete: "SET NULL",
	})
	@JoinColumn({ name: "category_id" })
	category!: Relation<Category | null>;

	@ManyToMany(() => Tag, (tag) => tag.listings)
	@JoinTable({
		name: "listing_tags",
		joinColumn: { name: "listing_id", referencedColumnName: "id" },
		inverseJoinColumn: { name: "tag_id", referencedColumnName: "id" },
	})
	tags!: Relation<Tag[]>;

	@Column({ type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
	createdAt!: Date;

	@Column({ type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
	endDate!: Date;

	@UpdateDateColumn({ type: "timestamptz" })
	updatedAt!: Date;

	/** How many users saved it to their Favoriten; counted whenever the listing is loaded. */
	@VirtualColumn({
		type: "int",
		query: (alias) =>
			`SELECT COUNT(*)::int FROM "saved_listings" WHERE "listing_id" = ${alias}."id"`,
	})
	favoriteCount!: number;

	// In order, the cover first, whichever query loaded them
	@AfterLoad()
	sortImages() {
		this.images?.sort((a, b) => a.position - b.position);
	}

	// The database returns the tags in any order, which can differ between queries (e.g. per sort)
	@AfterLoad()
	sortTags() {
		this.tags?.sort((a, b) => a.name.localeCompare(b.name, "de"));
	}
}

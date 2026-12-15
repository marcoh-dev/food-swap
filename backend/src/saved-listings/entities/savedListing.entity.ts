import { CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import type { Relation } from "typeorm";

import { Listing } from "../../listings/entities/listing.entity.ts";
import { User } from "../../users/entities/user.entity.ts";

/** A listing a user saved to their "Favoriten" (#61); deleted with the user or the listing. */
@Entity("saved_listings")
export class SavedListing {
	@PrimaryColumn({ name: "user_id", type: "uuid", primaryKeyConstraintName: "PK_saved_listings" })
	userId!: string;

	@ManyToOne(() => User, { onDelete: "CASCADE" })
	@JoinColumn({ name: "user_id", foreignKeyConstraintName: "FK_saved_listings_user_id" })
	user!: Relation<User>;

	// The primary key starts with user_id, so deleting a listing needs its own index
	@Index("IDX_saved_listings_listing_id")
	@PrimaryColumn({
		name: "listing_id",
		type: "uuid",
		primaryKeyConstraintName: "PK_saved_listings",
	})
	listingId!: string;

	@ManyToOne(() => Listing, { onDelete: "CASCADE" })
	@JoinColumn({ name: "listing_id", foreignKeyConstraintName: "FK_saved_listings_listing_id" })
	listing!: Relation<Listing>;

	@CreateDateColumn({ type: "timestamptz" })
	createdAt!: Date;
}

import "dotenv/config";
import "reflect-metadata";
import path from "path";
import { DataSource } from "typeorm";

import { RefreshToken } from "./auth/entities/refreshToken.entity.ts";
import { Category } from "./categories/entities/category.entity.ts";
import { Chat } from "./chats/entities/chat.entity.ts";
import { Message } from "./chats/entities/message.entity.ts";
import { Listing } from "./listings/entities/listing.entity.ts";
import { ListingImage } from "./listings/entities/listingImage.entity.ts";
import { Place } from "./places/entities/place.entity.ts";
import { PushSubscription } from "./push/entities/pushSubscription.entity.ts";
import { SavedListing } from "./saved-listings/entities/savedListing.entity.ts";
import { Tag } from "./tags/entities/tag.entity.ts";
import { User } from "./users/entities/user.entity.ts";

export const AppDataSource = new DataSource({
	type: "postgres",
	url: process.env.DATABASE_URL,
	entities: [
		Listing,
		ListingImage,
		User,
		Category,
		Tag,
		Chat,
		Message,
		Place,
		RefreshToken,
		PushSubscription,
		SavedListing,
	],
	migrations: [path.join(import.meta.dirname, "migrations", "*.{ts,js}")],
	synchronize: false, // Absolutely critical to disable this here
	ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
});

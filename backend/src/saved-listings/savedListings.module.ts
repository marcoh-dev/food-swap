import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { SavedListing } from "./entities/savedListing.entity.ts";
import { SavedListingsController } from "./savedListings.controller.ts";
import { SavedListingsService } from "./savedListings.service.ts";
import { ChatsModule } from "../chats/chats.module.ts";
import { ListingsModule } from "../listings/listings.module.ts";

@Module({
	imports: [TypeOrmModule.forFeature([SavedListing]), ListingsModule, ChatsModule],
	controllers: [SavedListingsController],
	providers: [SavedListingsService],
})
export class SavedListingsModule {}

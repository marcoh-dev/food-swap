import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { SavedListing } from "./entities/savedListing.entity.ts";
import { SavedListingsController } from "./savedListings.controller.ts";
import { SavedListingsService } from "./savedListings.service.ts";
import { ListingsModule } from "../listings/listings.module.ts";

@Module({
	imports: [TypeOrmModule.forFeature([SavedListing]), ListingsModule],
	controllers: [SavedListingsController],
	providers: [SavedListingsService],
})
export class SavedListingsModule {}

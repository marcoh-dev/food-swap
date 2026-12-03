import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { Listing } from "./entities/listing.entity.ts";
import { ListingsController } from "./listings.controller.ts";
import { ListingsService } from "./listings.service.ts";
import { CategoriesModule } from "../categories/categories.module.ts";
import { PlacesModule } from "../places/places.module.ts";
import { TagsModule } from "../tags/tags.module.ts";
import { User } from "../users/entities/user.entity.ts";

@Module({
	imports: [
		TypeOrmModule.forFeature([Listing, User]),
		CategoriesModule,
		TagsModule,
		PlacesModule,
	],
	controllers: [ListingsController],
	providers: [ListingsService],
	exports: [ListingsService, TypeOrmModule],
})
export class ListingsModule {}

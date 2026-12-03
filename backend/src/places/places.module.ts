import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { Place } from "./entities/place.entity.ts";
import { PlacesController } from "./places.controller.ts";
import { PlacesService } from "./places.service.ts";

@Module({
	imports: [TypeOrmModule.forFeature([Place])],
	controllers: [PlacesController],
	providers: [PlacesService],
	exports: [PlacesService, TypeOrmModule],
})
export class PlacesModule {}

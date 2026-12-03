import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { User } from "./entities/user.entity.ts";
import { UsersController } from "./users.controller.ts";
import { UsersService } from "./users.service.ts";
import { ListingsModule } from "../listings/listings.module.ts";
import { PlacesModule } from "../places/places.module.ts";

@Module({
	imports: [TypeOrmModule.forFeature([User]), ListingsModule, PlacesModule],
	controllers: [UsersController],
	providers: [UsersService],
	exports: [UsersService],
})
export class UsersModule {}

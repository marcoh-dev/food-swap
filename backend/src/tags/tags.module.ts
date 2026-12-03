import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { Tag } from "./entities/tag.entity.ts";
import { TagsController } from "./tags.controller.ts";
import { TagsService } from "./tags.service.ts";

@Module({
	imports: [TypeOrmModule.forFeature([Tag])],
	controllers: [TagsController],
	providers: [TagsService],
	exports: [TagsService, TypeOrmModule],
})
export class TagsModule {}

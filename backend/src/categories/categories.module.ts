import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { CategoriesController } from "./category.controller.ts";
import { CategoriesService } from "./category.service.ts";
import { Category } from "./entities/category.entity.ts";

@Module({
	imports: [TypeOrmModule.forFeature([Category])],
	controllers: [CategoriesController],
	providers: [CategoriesService],
	exports: [CategoriesService, TypeOrmModule],
})
export class CategoriesModule {}

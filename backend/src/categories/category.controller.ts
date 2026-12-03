import { Controller, Get, SerializeOptions } from "@nestjs/common";

import { CategoriesService } from "./category.service.ts";
import { CategoryResponseDto } from "./dtos/categoryResponse.dto.ts";
import { Public } from "../common/decorators/public.decorator.ts";

@Controller("categories")
export class CategoriesController {
	constructor(private readonly categoriesService: CategoriesService) {}

	@Public()
	@Get()
	@SerializeOptions({ type: CategoryResponseDto })
	findAll() {
		return this.categoriesService.findAll();
	}
}

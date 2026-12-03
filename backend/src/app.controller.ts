import { Controller, Get } from "@nestjs/common";

import { AppService } from "./app.service.ts";
import { Public } from "./common/decorators/public.decorator.ts";

@Controller()
export class AppController {
	constructor(private readonly appService: AppService) {}

	@Public()
	@Get()
	getHello(): string {
		return this.appService.getHello();
	}
}

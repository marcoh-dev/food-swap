import {
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	ParseUUIDPipe,
	Put,
	Query,
	Request,
	SerializeOptions,
} from "@nestjs/common";

import { SavedListingsService } from "./savedListings.service.ts";
import type { AuthenticatedRequest } from "../auth/login.types.ts";
import { PaginationQueryDto } from "../common/dtos/paginationQuery.dto.ts";
import { PaginatedListingsResponseDto } from "../listings/dtos/paginatedListingsResponse.dto.ts";

@Controller("saved-listings")
export class SavedListingsController {
	constructor(private readonly savedListingsService: SavedListingsService) {}

	@Get()
	@SerializeOptions({ type: PaginatedListingsResponseDto })
	findAll(@Query() query: PaginationQueryDto, @Request() req: AuthenticatedRequest) {
		return this.savedListingsService.findAll(query, req.user);
	}

	@Get("ids")
	findIds(@Request() req: AuthenticatedRequest) {
		return this.savedListingsService.findIds(req.user);
	}

	@Put(":listingId")
	@HttpCode(HttpStatus.NO_CONTENT)
	save(
		@Param("listingId", ParseUUIDPipe) listingId: string,
		@Request() req: AuthenticatedRequest,
	) {
		return this.savedListingsService.save(listingId, req.user);
	}

	@Delete(":listingId")
	@HttpCode(HttpStatus.NO_CONTENT)
	remove(
		@Param("listingId", ParseUUIDPipe) listingId: string,
		@Request() req: AuthenticatedRequest,
	) {
		return this.savedListingsService.remove(listingId, req.user);
	}
}

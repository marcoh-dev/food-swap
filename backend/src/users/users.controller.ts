import {
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	ParseUUIDPipe,
	Patch,
	Query,
	Request,
	SerializeOptions,
} from "@nestjs/common";

import { UserResponseDto } from "./dtos/userResponse.dto.ts";
import { UsersService } from "./users.service.ts";
import type { AuthenticatedRequest, OptionalAuthRequest } from "../auth/login.types.ts";
import { UpdateUserDto } from "./dtos/updateUser.dto.ts";
import { OptionalAuth, Public } from "../common/decorators/public.decorator.ts";
import { PaginationQueryDto } from "../common/dtos/paginationQuery.dto.ts";
import { PaginatedListingsResponseDto } from "../listings/dtos/paginatedListingsResponse.dto.ts";
import { ListingsService } from "../listings/listings.service.ts";

@Controller("users")
export class UsersController {
	constructor(
		private readonly usersService: UsersService,
		private readonly listingsService: ListingsService,
	) {}

	@Public()
	@Get(":id")
	@SerializeOptions({ type: UserResponseDto })
	findOne(@Param("id", ParseUUIDPipe) id: string) {
		return this.usersService.findOne(id);
	}

	// Logged in as this user, the owner also sees their deactivated and ended listings
	@OptionalAuth()
	@Get(":id/listings")
	@SerializeOptions({ type: PaginatedListingsResponseDto })
	findAllListingsByUser(
		@Param("id", ParseUUIDPipe) userId: string,
		@Query() query: PaginationQueryDto,
		@Request() request: OptionalAuthRequest,
	) {
		return this.listingsService.findAllByUser(query, userId, request.user?.id);
	}

	@Patch(":id")
	@SerializeOptions({ type: UserResponseDto })
	update(
		@Param("id", ParseUUIDPipe) id: string,
		@Body() userPayload: UpdateUserDto,
		@Request() req: AuthenticatedRequest,
	) {
		return this.usersService.update(id, userPayload, req.user);
	}

	@Delete(":id")
	@HttpCode(HttpStatus.NO_CONTENT)
	delete(@Param("id", ParseUUIDPipe) id: string, @Request() req: AuthenticatedRequest) {
		return this.usersService.remove(id, req.user);
	}
}

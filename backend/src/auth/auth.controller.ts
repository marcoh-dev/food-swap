import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	Post,
	Request,
	SerializeOptions,
	UseGuards,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { Throttle } from "@nestjs/throttler";

import { AuthService } from "./auth.service.ts";
import { LoginDto } from "./dtos/login.dto.ts";
import { RefreshTokenDto } from "./dtos/refreshToken.dto.ts";
import type { AuthenticatedRequest } from "./login.types.ts";
import { Public } from "../common/decorators/public.decorator.ts";
import { LOGIN_LIMIT, REGISTRATION_LIMIT } from "../common/rateLimits.ts";
import { CreateUserDto } from "../users/dtos/createUser.dto.ts";
import { CurrentUserResponseDto } from "../users/dtos/currentUserResponse.dto.ts";
import { UsersService } from "../users/users.service.ts";

@Controller("auth")
export class AuthController {
	constructor(
		private readonly authService: AuthService,
		private readonly usersService: UsersService,
	) {}

	@Public()
	@Throttle({ default: REGISTRATION_LIMIT })
	@Post("register")
	async register(@Body() userPayload: CreateUserDto) {
		const user = await this.usersService.createUser(userPayload);
		return this.authService.login(user);
	}

	@Public()
	@Throttle({ default: LOGIN_LIMIT })
	@UseGuards(AuthGuard("local"))
	@Post("login")
	login(@Request() req: AuthenticatedRequest, @Body() _loginDto: LoginDto) {
		return this.authService.login(req.user);
	}

	@Public()
	@Post("refresh")
	refresh(@Body() { refresh_token }: RefreshTokenDto) {
		return this.authService.refresh(refresh_token);
	}

	@Public()
	@Post("logout")
	@HttpCode(HttpStatus.NO_CONTENT)
	logout(@Body() { refresh_token }: RefreshTokenDto) {
		return this.authService.logout(refresh_token);
	}

	@Post("logout-all")
	@HttpCode(HttpStatus.NO_CONTENT)
	logoutEverywhere(@Request() req: AuthenticatedRequest) {
		return this.authService.logoutEverywhere(req.user.id);
	}

	@Get("me")
	@SerializeOptions({ type: CurrentUserResponseDto })
	getMe(@Request() req: AuthenticatedRequest) {
		return this.usersService.findCurrent(req.user.id);
	}
}

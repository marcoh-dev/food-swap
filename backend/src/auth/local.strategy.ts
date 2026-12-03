import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import passportLocal from "passport-local";

import { AuthService } from "./auth.service.ts";
import { User } from "../users/entities/user.entity.ts";

// Default import: Vitest doesn't see the named export of this CommonJS package (Node does)
const { Strategy } = passportLocal;

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
	constructor(private authService: AuthService) {
		super();
	}

	async validate(username: string, password: string): Promise<Omit<User, "passwordHash">> {
		const user = await this.authService.validateUser(username, password);
		if (!user) {
			throw new UnauthorizedException("Invalid credentials");
		}
		return user;
	}
}

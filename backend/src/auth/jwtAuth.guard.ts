import { ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { AuthGuard } from "@nestjs/passport";
import type { Request } from "express";

import { IS_OPTIONAL_AUTH_KEY, IS_PUBLIC_KEY } from "../common/decorators/public.decorator.ts";

@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {
	constructor(private reflector: Reflector) {
		super();
	}

	override canActivate(context: ExecutionContext) {
		const targets = [context.getHandler(), context.getClass()];

		if (this.reflector.getAllAndOverride<boolean>(IS_OPTIONAL_AUTH_KEY, targets)) {
			// Without a token the request runs logged out; a sent token is checked as usual
			const request = context.switchToHttp().getRequest<Request>();
			if (!request.headers.authorization) {
				return true;
			}
			return super.canActivate(context);
		}

		if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) {
			return true;
		}
		return super.canActivate(context);
	}
}

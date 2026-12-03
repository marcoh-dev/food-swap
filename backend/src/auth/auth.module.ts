import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { TypeOrmModule } from "@nestjs/typeorm";

import { AuthController } from "./auth.controller.ts";
import { AuthService } from "./auth.service.ts";
import { RefreshToken } from "./entities/refreshToken.entity.ts";
import { JwtStrategy } from "./jwt.strategy.ts";
import { LocalStrategy } from "./local.strategy.ts";
import { ChatsModule } from "../chats/chats.module.ts";
import { PushModule } from "../push/push.module.ts";
import { User } from "../users/entities/user.entity.ts";
import { UsersModule } from "../users/users.module.ts";

@Module({
	imports: [
		UsersModule,
		ChatsModule,
		PushModule,
		PassportModule,
		TypeOrmModule.forFeature([RefreshToken, User]),
		JwtModule.registerAsync({
			// Global, so the chat gateway can create and check socket tickets without importing this module
			global: true,
			inject: [ConfigService],
			useFactory: (configService: ConfigService) => ({
				secret: configService.getOrThrow<string>("JWT_SECRET"),
				signOptions: {
					// Short, because access tokens can't be revoked; the apps renew them with the refresh token
					expiresIn: "15m",
				},
			}),
		}),
	],
	controllers: [AuthController],
	providers: [AuthService, LocalStrategy, JwtStrategy],
	exports: [JwtModule],
})
export class AuthModule {}

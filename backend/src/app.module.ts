import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { ScheduleModule } from "@nestjs/schedule";
import { ThrottlerModule } from "@nestjs/throttler";
import { TypeOrmModule } from "@nestjs/typeorm";

import { AppController } from "./app.controller.ts";
import { AppService } from "./app.service.ts";
import { AuthModule } from "./auth/auth.module.ts";
import { RefreshToken } from "./auth/entities/refreshToken.entity.ts";
import { JwtAuthGuard } from "./auth/jwtAuth.guard.ts";
import { CategoriesModule } from "./categories/categories.module.ts";
import { Category } from "./categories/entities/category.entity.ts";
import { ChatsModule } from "./chats/chats.module.ts";
import { Chat } from "./chats/entities/chat.entity.ts";
import { Message } from "./chats/entities/message.entity.ts";
import { ClientIpThrottlerGuard } from "./common/guards/clientIpThrottler.guard.ts";
import { GENERAL_LIMIT } from "./common/rateLimits.ts";
import { Listing } from "./listings/entities/listing.entity.ts";
import { ListingImage } from "./listings/entities/listingImage.entity.ts";
import { ListingsModule } from "./listings/listings.module.ts";
import { Place } from "./places/entities/place.entity.ts";
import { PlacesModule } from "./places/places.module.ts";
import { PushSubscription } from "./push/entities/pushSubscription.entity.ts";
import { PushModule } from "./push/push.module.ts";
import { SavedListing } from "./saved-listings/entities/savedListing.entity.ts";
import { SavedListingsModule } from "./saved-listings/savedListings.module.ts";
import { Tag } from "./tags/entities/tag.entity.ts";
import { TagsModule } from "./tags/tags.module.ts";
import { User } from "./users/entities/user.entity.ts";
import { UsersModule } from "./users/users.module.ts";

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
		}),
		TypeOrmModule.forRootAsync({
			inject: [ConfigService],
			useFactory: (configService: ConfigService) => ({
				type: "postgres",
				url: configService.getOrThrow<string>("DATABASE_URL"),
				entities: [
					User,
					Listing,
					ListingImage,
					Chat,
					Message,
					Category,
					Tag,
					Place,
					RefreshToken,
					PushSubscription,
					SavedListing,
				],
				synchronize: false,
				logging: false,
				enableWAL: true,
				statementCacheSize: 100,
			}),
		}),
		ScheduleModule.forRoot(),
		ThrottlerModule.forRoot({ throttlers: [GENERAL_LIMIT] }),
		AuthModule,
		UsersModule,
		ListingsModule,
		ChatsModule,
		CategoriesModule,
		TagsModule,
		PlacesModule,
		PushModule,
		SavedListingsModule,
	],
	controllers: [AppController],
	providers: [
		AppService,
		// Rate limits first, so failed logins and requests without a login count too
		{ provide: APP_GUARD, useClass: ClientIpThrottlerGuard },
		{ provide: APP_GUARD, useClass: JwtAuthGuard },
	],
})
export class AppModule {}

import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { ChatsController } from "./chats.controller.ts";
import { ChatsGateway } from "./chats.gateway.ts";
import { ChatsService } from "./chats.service.ts";
import { Chat } from "./entities/chat.entity.ts";
import { Message } from "./entities/message.entity.ts";
import { Listing } from "../listings/entities/listing.entity.ts";
import { PushModule } from "../push/push.module.ts";
import { User } from "../users/entities/user.entity.ts";

@Module({
	imports: [TypeOrmModule.forFeature([Chat, Message, User, Listing]), PushModule],
	controllers: [ChatsController],
	providers: [ChatsService, ChatsGateway],
	exports: [ChatsService, ChatsGateway, TypeOrmModule],
})
export class ChatsModule {}

import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { PushSubscription } from "./entities/pushSubscription.entity.ts";
import { PushController } from "./push.controller.ts";
import { PushService } from "./push.service.ts";

@Module({
	imports: [TypeOrmModule.forFeature([PushSubscription])],
	controllers: [PushController],
	providers: [PushService],
	exports: [PushService],
})
export class PushModule {}

import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";

import { AppModule } from "./app.module.ts";
import { configureApp } from "./configureApp.ts";

const port = process.env.PORT ?? 3000;

async function bootstrap() {
	const app = await NestFactory.create<NestExpressApplication>(AppModule);
	// A proxy sits in front of the backend server; this makes req.ip the client's IP, not the proxy's
	app.set("trust proxy", 1);
	configureApp(app);

	app.enableCors({
		origin: "*",
	});
	await app.listen(port);
	console.log(`http://localhost:${port}`);
}

void bootstrap();

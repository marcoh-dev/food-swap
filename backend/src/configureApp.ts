import { ClassSerializerInterceptor, INestApplication, ValidationPipe } from "@nestjs/common";
import { Reflector } from "@nestjs/core";

/**
 * How every request is handled: bodies and query strings are validated against the DTOs (strings
 * become numbers where a DTO expects one), and responses only contain the DTOs' fields. Used by
 * main.ts and the integration tests, so the tests run like production.
 */
export function configureApp(app: INestApplication) {
	app.useGlobalPipes(
		new ValidationPipe({
			whitelist: true,
			forbidNonWhitelisted: true,
			transform: true,
			transformOptions: {
				enableImplicitConversion: true,
			},
		}),
	);
	app.useGlobalInterceptors(
		new ClassSerializerInterceptor(app.get(Reflector), {
			excludeExtraneousValues: true,
		}),
	);
}

import { getBerlinDay, shiftDay } from "@food-swap/shared/dates";
import type { ListingResponse } from "@food-swap/shared/types";
import { ClassSerializerInterceptor, INestApplication, ValidationPipe } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";
import { DataSource, IsNull, Not, Repository } from "typeorm";

import { AppModule } from "../src/app.module.ts";
import { resetRateLimits } from "./setup/rate-limits.ts";
import { endOfDay } from "../src/common/utils/berlin-date.ts";
import { Listing, ListingStatus, ListingType } from "../src/listings/entities/listing.entity.ts";
import { Place } from "../src/places/entities/place.entity.ts";
import { User } from "../src/users/entities/user.entity.ts";

const PASSWORD = "Tomate123!";
const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";

describe("Listing owner checks (integration)", () => {
	let app: INestApplication<App>;
	let dataSource: DataSource;
	let listings: Repository<Listing>;
	let owner: User;
	let ownerToken: string;
	let otherToken: string;
	let place: Place;

	const api = () => request(app.getHttpServer());

	const register = async (username: string) => {
		const response = await api()
			.post("/auth/register")
			.send({ username, password: PASSWORD })
			.expect(201);
		return (response.body as { access_token: string }).access_token;
	};

	const edit = (id: string, token: string) =>
		api()
			.patch(`/listings/${id}`)
			.set("Authorization", `Bearer ${token}`)
			.send({ title: "Neue Tomaten" });

	const changeStatus = (id: string, token: string) =>
		api()
			.patch(`/listings/${id}/status`)
			.set("Authorization", `Bearer ${token}`)
			.send({ status: ListingStatus.RESERVED });

	const remove = (id: string, token: string) =>
		api().delete(`/listings/${id}`).set("Authorization", `Bearer ${token}`);

	const createListing = () =>
		listings.save(
			listings.create({
				title: "Tomaten",
				description: "Owner test",
				type: ListingType.GIVEAWAY,
				owner,
				placeId: place.id,
				endDate: endOfDay(shiftDay(getBerlinDay(), { days: 7 })),
			}),
		);

	beforeAll(async () => {
		const moduleRef = await Test.createTestingModule({
			imports: [AppModule],
		}).compile();

		// Like main.ts: responses only contain the DTOs' fields
		app = moduleRef.createNestApplication();
		app.useGlobalPipes(
			new ValidationPipe({
				whitelist: true,
				forbidNonWhitelisted: true,
				transform: true,
				transformOptions: { enableImplicitConversion: true },
			}),
		);
		app.useGlobalInterceptors(
			new ClassSerializerInterceptor(app.get(Reflector), { excludeExtraneousValues: true }),
		);
		await app.init();

		dataSource = app.get(DataSource);
		listings = dataSource.getRepository(Listing);
		place = await dataSource
			.getRepository(Place)
			.findOneOrFail({ where: { postalCode: Not(IsNull()) } });
	});

	beforeEach(async () => {
		await dataSource.query('TRUNCATE "messages", "chats", "listings", "users" CASCADE');
		resetRateLimits(app);
		ownerToken = await register("anna_owner");
		otherToken = await register("bernd_other");
		owner = await dataSource.getRepository(User).findOneByOrFail({ username: "anna_owner" });
	});

	afterAll(async () => {
		await app.close();
	});

	it("lets the owner edit, change the status of and delete a listing", async () => {
		const listing = await createListing();

		const edited = await edit(listing.id, ownerToken).expect(200);
		const changed = await changeStatus(listing.id, ownerToken).expect(200);
		await remove(listing.id, ownerToken).expect(204);

		expect((edited.body as ListingResponse).title).toBe("Neue Tomaten");
		expect((changed.body as ListingResponse).status).toBe(ListingStatus.RESERVED);
		expect(await listings.existsBy({ id: listing.id })).toBe(false);
	});

	it("doesn't let anyone else edit, change the status of or delete a listing", async () => {
		const listing = await createListing();

		await edit(listing.id, otherToken).expect(403);
		await changeStatus(listing.id, otherToken).expect(403);
		await remove(listing.id, otherToken).expect(403);

		const unchanged = await listings.findOneByOrFail({ id: listing.id });
		expect(unchanged.title).toBe("Tomaten");
		expect(unchanged.status).toBe(ListingStatus.ACTIVE);
	});

	it("answers 404 for a listing that doesn't exist", async () => {
		await edit(UNKNOWN_ID, ownerToken).expect(404);
		await changeStatus(UNKNOWN_ID, ownerToken).expect(404);
		await remove(UNKNOWN_ID, ownerToken).expect(404);
	});
});

import { getBerlinDay, shiftDay } from "@food-swap/shared/dates";
import type { ListingResponse, PaginatedListingsResponse } from "@food-swap/shared/types";
import { ClassSerializerInterceptor, INestApplication, ValidationPipe } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";
import { DataSource, IsNull, Not, Repository } from "typeorm";

import { AppModule } from "../src/app.module.ts";
import { endOfDay } from "../src/common/utils/berlin-date.ts";
import { Listing, ListingType } from "../src/listings/entities/listing.entity.ts";
import { ListingImage } from "../src/listings/entities/listingImage.entity.ts";
import { ListingsService } from "../src/listings/listings.service.ts";
import { Place } from "../src/places/entities/place.entity.ts";
import { User } from "../src/users/entities/user.entity.ts";

const COVER_URL = "https://example.com/cover.jpg";
const SECOND_URL = "https://example.com/second.jpg";
// The start of a JPEG file
const PHOTO = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

describe("Listing images (integration)", () => {
	let app: INestApplication<App>;
	let dataSource: DataSource;
	let listings: Repository<Listing>;
	let images: Repository<ListingImage>;
	let owner: User;
	let place: Place;

	const createListing = (endDay = shiftDay(getBerlinDay(), { days: 7 })) =>
		listings.save(
			listings.create({
				title: "Tomaten",
				description: "Images test",
				type: ListingType.GIVEAWAY,
				owner,
				placeId: place.id,
				endDate: endOfDay(endDay),
			}),
		);

	const addImage = (listing: Listing, position: number, url: string) =>
		images.save(images.create({ listingId: listing.id, position, url }));

	const addPhoto = (listing: Listing, position: number) =>
		images.save(
			images.create({
				listingId: listing.id,
				position,
				data: PHOTO,
				contentType: "image/jpeg",
			}),
		);

	beforeAll(async () => {
		const moduleRef = await Test.createTestingModule({
			imports: [AppModule],
		}).compile();

		// Like main.ts: query strings become numbers, responses only contain the DTOs' fields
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
		images = dataSource.getRepository(ListingImage);
		place = await dataSource
			.getRepository(Place)
			.findOneOrFail({ where: { postalCode: Not(IsNull()) } });
	});

	beforeEach(async () => {
		await dataSource.query('TRUNCATE "messages", "chats", "listings", "users" CASCADE');
		const users = dataSource.getRepository(User);
		owner = await users.save(users.create({ username: "owner", passwordHash: "not-used" }));
	});

	afterAll(async () => {
		await app.close();
	});

	it("returns the images in order, with only id and url", async () => {
		// Added in reverse order, so the order can only come from the position
		const listing = await createListing();
		const second = await addImage(listing, 1, SECOND_URL);
		const cover = await addImage(listing, 0, COVER_URL);
		const expected = [
			{ id: cover.id, url: COVER_URL },
			{ id: second.id, url: SECOND_URL },
		];

		const detail = await request(app.getHttpServer()).get(`/listings/${listing.id}`);
		const list = await request(app.getHttpServer()).get("/listings");

		expect((detail.body as ListingResponse).images).toEqual(expected);
		expect((list.body as PaginatedListingsResponse).data[0]?.images).toEqual(expected);
	});

	it("returns an empty list for a listing without images", async () => {
		// Clients show the placeholder for an empty list
		const listing = await createListing();

		const response = await request(app.getHttpServer()).get(`/listings/${listing.id}`);

		expect((response.body as ListingResponse).images).toEqual([]);
	});

	it("deletes the images with an expired listing", async () => {
		// The nightly cleanup deletes listings 29 days after their end; their images go with them
		const listing = await createListing(shiftDay(getBerlinDay(), { days: -29 }));
		await addImage(listing, 0, COVER_URL);

		await app.get(ListingsService).deleteExpired(new Date(), "daily");

		expect(await images.count({ where: { listingId: listing.id } })).toBe(0);
	});

	it("returns the path of an uploaded photo next to images hosted elsewhere", async () => {
		// Clients put the backend's address in front of the path
		const listing = await createListing();
		const photo = await addPhoto(listing, 0);
		await addImage(listing, 1, SECOND_URL);

		const response = await request(app.getHttpServer()).get(`/listings/${listing.id}`);

		expect((response.body as ListingResponse).images.map((image) => image.url)).toEqual([
			`/images/${photo.id}`,
			SECOND_URL,
		]);
	});

	it("serves an uploaded photo with its type, kept in the cache for good", async () => {
		const listing = await createListing();
		const photo = await addPhoto(listing, 0);

		const response = await request(app.getHttpServer()).get(`/images/${photo.id}`);

		expect(response.status).toBe(200);
		expect(response.headers["content-type"]).toBe("image/jpeg");
		expect(response.headers["cache-control"]).toBe("public, max-age=31536000, immutable");
		expect(response.headers["x-content-type-options"]).toBe("nosniff");
		expect(response.body).toEqual(PHOTO);
	});

	it("answers 404 for an image hosted elsewhere and for an unknown ID", async () => {
		// Only uploaded photos are served; a URL image has no bytes here
		const listing = await createListing();
		const hosted = await addImage(listing, 0, COVER_URL);

		const hostedResponse = await request(app.getHttpServer()).get(`/images/${hosted.id}`);
		const unknownResponse = await request(app.getHttpServer()).get(
			"/images/00000000-0000-4000-8000-000000000000",
		);

		expect(hostedResponse.status).toBe(404);
		expect(unknownResponse.status).toBe(404);
	});

	it("doesn't load the photo bytes with the listing", async () => {
		// Lists would otherwise read every photo from the database
		const listing = await createListing();
		await addPhoto(listing, 0);

		const loaded = await listings.findOneOrFail({
			where: { id: listing.id },
			relations: { images: true },
		});

		expect(loaded.images[0]?.data).toBeUndefined();
	});
});

import { getBerlinDay, shiftDay } from "@food-swap/shared/dates";
import { LISTING_IMAGE_MAX_BYTES, LISTING_IMAGES_MAX } from "@food-swap/shared/schemas/listing";
import type { ListingResponse, PaginatedListingsResponse } from "@food-swap/shared/types";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";
import { DataSource, IsNull, Not, Repository } from "typeorm";

import { AppModule } from "../src/app.module.ts";
import { configureApp } from "../src/configureApp.ts";
import { resetRateLimits } from "./setup/rate-limits.ts";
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
const PASSWORD = "Tomate123!";

describe("Listing images (integration)", () => {
	let app: INestApplication<App>;
	let dataSource: DataSource;
	let listings: Repository<Listing>;
	let images: Repository<ListingImage>;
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

	const upload = (listing: Listing, file: Buffer, token = ownerToken) =>
		api()
			.post(`/listings/${listing.id}/images`)
			.set("Authorization", `Bearer ${token}`)
			.attach("image", file, { filename: "photo.jpg", contentType: "image/jpeg" });

	const deleteImage = (listing: Listing, image: ListingImage, token = ownerToken) =>
		api()
			.delete(`/listings/${listing.id}/images/${image.id}`)
			.set("Authorization", `Bearer ${token}`);

	const reorder = (listing: Listing, imageIds: string[], token = ownerToken) =>
		api()
			.put(`/listings/${listing.id}/images/order`)
			.set("Authorization", `Bearer ${token}`)
			.send({ imageIds });

	const imageUrls = async (listing: Listing) =>
		((await api().get(`/listings/${listing.id}`)).body as ListingResponse).images.map(
			(image) => image.url,
		);

	const countImages = (listing: Listing) => images.count({ where: { listingId: listing.id } });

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

		app = moduleRef.createNestApplication();
		configureApp(app);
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
		resetRateLimits(app);
		ownerToken = await register("anna_owner");
		otherToken = await register("bernd_other");
		owner = await dataSource.getRepository(User).findOneByOrFail({ username: "anna_owner" });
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

	it("uploads a photo and keeps the type from its content, not from what the client says", async () => {
		// A PNG sent as "photo.jpg" with type image/jpeg is still stored and served as PNG
		const listing = await createListing();
		const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);

		const response = await upload(listing, png).expect(201);
		const { id, url } = response.body as { id: string; url: string };
		const served = await api().get(url).expect(200);

		expect(url).toBe(`/images/${id}`);
		expect(served.headers["content-type"]).toBe("image/png");
		expect(served.body).toEqual(png);
	});

	it("adds a new photo after the listing's images", async () => {
		const listing = await createListing();
		await addImage(listing, 0, COVER_URL);

		const uploaded = (await upload(listing, PHOTO).expect(201)).body as { url: string };
		const response = await api().get(`/listings/${listing.id}`);

		expect((response.body as ListingResponse).images.map((image) => image.url)).toEqual([
			COVER_URL,
			uploaded.url,
		]);
	});

	it("rejects a photo beyond the limit of 3", async () => {
		const listing = await createListing();
		for (let position = 0; position < LISTING_IMAGES_MAX; position++) {
			await addPhoto(listing, position);
		}

		await upload(listing, PHOTO).expect(409);

		expect(await countImages(listing)).toBe(LISTING_IMAGES_MAX);
	});

	it("rejects a photo larger than 1 MB", async () => {
		// Starts like a JPEG, so only the size is wrong
		const listing = await createListing();
		const tooLarge = Buffer.concat([PHOTO, Buffer.alloc(LISTING_IMAGE_MAX_BYTES)]);

		await upload(listing, tooLarge).expect(413);

		expect(await countImages(listing)).toBe(0);
	});

	it("rejects a file that isn't JPEG, PNG or WebP, whatever its name and type say", async () => {
		const listing = await createListing();

		await upload(listing, Buffer.from("<script>alert(1)</script>")).expect(415);

		expect(await countImages(listing)).toBe(0);
	});

	it("rejects an upload without a photo", async () => {
		const listing = await createListing();

		await api()
			.post(`/listings/${listing.id}/images`)
			.set("Authorization", `Bearer ${ownerToken}`)
			.expect(400);
	});

	it("only lets the owner upload photos", async () => {
		const listing = await createListing();

		await upload(listing, PHOTO, otherToken).expect(403);
		await api()
			.post(`/listings/${listing.id}/images`)
			.attach("image", PHOTO, "photo.jpg")
			.expect(401);

		expect(await countImages(listing)).toBe(0);
	});

	it("deletes an uploaded photo and an image hosted elsewhere", async () => {
		// Mock listings only have hosted images, which the owner can remove too
		const listing = await createListing();
		const photo = await addPhoto(listing, 0);
		const hosted = await addImage(listing, 1, COVER_URL);

		await deleteImage(listing, photo).expect(204);
		await deleteImage(listing, hosted).expect(204);

		expect(await countImages(listing)).toBe(0);
	});

	it("doesn't delete an image of someone else's listing or through another listing", async () => {
		const listing = await createListing();
		const otherListing = await createListing();
		const photo = await addPhoto(listing, 0);

		await deleteImage(listing, photo, otherToken).expect(403);
		await deleteImage(otherListing, photo).expect(404);

		expect(await countImages(listing)).toBe(1);
	});

	it("saves a new order, so another image becomes the cover", async () => {
		const listing = await createListing();
		const cover = await addImage(listing, 0, COVER_URL);
		const second = await addImage(listing, 1, SECOND_URL);

		await reorder(listing, [second.id, cover.id]).expect(204);

		expect(await imageUrls(listing)).toEqual([SECOND_URL, COVER_URL]);
	});

	it("rejects an order that doesn't hold exactly the listing's images", async () => {
		// Missing, foreign and duplicate IDs, and a body without a list
		const listing = await createListing();
		const otherListing = await createListing();
		const cover = await addImage(listing, 0, COVER_URL);
		const second = await addImage(listing, 1, SECOND_URL);
		const foreign = await addImage(otherListing, 0, COVER_URL);

		await reorder(listing, [second.id]).expect(400);
		await reorder(listing, [second.id, cover.id, foreign.id]).expect(400);
		await reorder(listing, [second.id, foreign.id]).expect(400);
		await reorder(listing, [second.id, second.id]).expect(400);
		await api()
			.put(`/listings/${listing.id}/images/order`)
			.set("Authorization", `Bearer ${ownerToken}`)
			.send({})
			.expect(400);

		expect(await imageUrls(listing)).toEqual([COVER_URL, SECOND_URL]);
	});

	it("only lets the owner change the order", async () => {
		const listing = await createListing();
		const cover = await addImage(listing, 0, COVER_URL);
		const second = await addImage(listing, 1, SECOND_URL);
		const order = [second.id, cover.id];

		await reorder(listing, order, otherToken).expect(403);
		await api()
			.put(`/listings/${listing.id}/images/order`)
			.send({ imageIds: order })
			.expect(401);

		expect(await imageUrls(listing)).toEqual([COVER_URL, SECOND_URL]);
	});

	it("answers 404 for the order of an unknown listing", async () => {
		await api()
			.put("/listings/00000000-0000-4000-8000-000000000000/images/order")
			.set("Authorization", `Bearer ${ownerToken}`)
			.send({ imageIds: [] })
			.expect(404);
	});
});

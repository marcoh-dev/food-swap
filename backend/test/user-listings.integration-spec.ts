import { getBerlinDay, shiftDay } from "@food-swap/shared/dates";
import type { PaginatedListingsResponse } from "@food-swap/shared/types";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";
import { DataSource, IsNull, Not, Repository } from "typeorm";

import { AppModule } from "../src/app.module.ts";
import { resetRateLimits } from "./setup/rate-limits.ts";
import { endOfDay } from "../src/common/utils/berlin-date.ts";
import { configureApp } from "../src/configureApp.ts";
import { Listing, ListingStatus, ListingType } from "../src/listings/entities/listing.entity.ts";
import { Place } from "../src/places/entities/place.entity.ts";
import { User } from "../src/users/entities/user.entity.ts";

const PASSWORD = "Tomate123!";

describe("A user's listings (integration)", () => {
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

	const createListing = (
		title: string,
		{ status = ListingStatus.ACTIVE, endsInDays = 7, type = ListingType.GIVEAWAY } = {},
	) =>
		listings.save(
			listings.create({
				title,
				description: "Profile test",
				type,
				status,
				owner,
				placeId: place.id,
				endDate: endOfDay(shiftDay(getBerlinDay(), { days: endsInDays })),
			}),
		);

	const titlesFor = async (token?: string, query = "") => {
		const call = api().get(`/users/${owner.id}/listings${query}`);
		if (token) call.set("Authorization", `Bearer ${token}`);
		const response = await call.expect(200);
		return (response.body as PaginatedListingsResponse).data
			.map((listing) => listing.title)
			.sort();
	};

	beforeAll(async () => {
		const moduleRef = await Test.createTestingModule({
			imports: [AppModule],
		}).compile();

		app = moduleRef.createNestApplication();
		configureApp(app);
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

		await createListing("Aktiv");
		await createListing("Reserviert", { status: ListingStatus.RESERVED });
		await createListing("Deaktiviert", { status: ListingStatus.DEACTIVATED });
		await createListing("Abgelaufen", { endsInDays: -1 });
	});

	afterAll(async () => {
		await app.close();
	});

	it("shows logged-out visitors only active and reserved listings that haven't ended", async () => {
		expect(await titlesFor()).toEqual(["Aktiv", "Reserviert"]);
	});

	it("shows other users only active and reserved listings that haven't ended", async () => {
		expect(await titlesFor(otherToken)).toEqual(["Aktiv", "Reserviert"]);
	});

	it("shows the owner all their listings", async () => {
		expect(await titlesFor(ownerToken)).toEqual([
			"Abgelaufen",
			"Aktiv",
			"Deaktiviert",
			"Reserviert",
		]);
	});

	it("counts only the listings it shows", async () => {
		const response = await api().get(`/users/${owner.id}/listings`).expect(200);

		expect((response.body as PaginatedListingsResponse).meta.total).toBe(2);
	});

	it("filters by type", async () => {
		await createListing("Tausch", { type: ListingType.SWAP });

		expect(await titlesFor(undefined, "?type=swap")).toEqual(["Tausch"]);
	});

	it("rejects an invalid token instead of answering as logged out", async () => {
		await api()
			.get(`/users/${owner.id}/listings`)
			.set("Authorization", "Bearer not-a-token")
			.expect(401);
	});
});

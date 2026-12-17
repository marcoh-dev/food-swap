import { getBerlinDay, shiftDay } from "@food-swap/shared/dates";
import type { ListingResponse, PaginatedListingsResponse } from "@food-swap/shared/types";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";
import { DataSource, IsNull, Not, Repository } from "typeorm";

import { AppModule } from "../src/app.module.ts";
import { resetRateLimits } from "./setup/rate-limits.ts";
import { ChatsGateway } from "../src/chats/chats.gateway.ts";
import { endOfDay } from "../src/common/utils/berlin-date.ts";
import { configureApp } from "../src/configureApp.ts";
import { Listing, ListingStatus, ListingType } from "../src/listings/entities/listing.entity.ts";
import { Place } from "../src/places/entities/place.entity.ts";
import { SavedListing } from "../src/saved-listings/entities/savedListing.entity.ts";
import { User } from "../src/users/entities/user.entity.ts";

const PASSWORD = "Tomate123!";
const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";

describe("Saved listings (integration)", () => {
	let app: INestApplication<App>;
	let dataSource: DataSource;
	let listings: Repository<Listing>;
	let savedListings: Repository<SavedListing>;
	let owner: User;
	let ownerToken: string;
	let saverToken: string;
	let place: Place;

	const api = () => request(app.getHttpServer());

	const register = async (username: string) => {
		const response = await api()
			.post("/auth/register")
			.send({ username, password: PASSWORD })
			.expect(201);
		return (response.body as { access_token: string }).access_token;
	};

	const save = (id: string, token: string) =>
		api().put(`/saved-listings/${id}`).set("Authorization", `Bearer ${token}`);

	const unsave = (id: string, token: string) =>
		api().delete(`/saved-listings/${id}`).set("Authorization", `Bearer ${token}`);

	const savedIds = async (token: string) => {
		const response = await api()
			.get("/saved-listings/ids")
			.set("Authorization", `Bearer ${token}`)
			.expect(200);
		return response.body as string[];
	};

	const savedTitles = async (token: string, query = "") => {
		const response = await api()
			.get(`/saved-listings${query}`)
			.set("Authorization", `Bearer ${token}`)
			.expect(200);
		return (response.body as PaginatedListingsResponse).data.map((listing) => listing.title);
	};

	/** Records the socket's events from now on as [receiver, event, payload] */
	const recordSocketEvents = () => {
		const events: unknown[][] = [];
		const { server } = app.get(ChatsGateway);
		const recordFor = (receiver: string) => (event: string, payload: unknown) =>
			events.push([receiver, event, payload]) > 0;

		vi.spyOn(server, "emit").mockImplementation(recordFor("everyone"));
		vi.spyOn(server, "to").mockImplementation(
			(room) =>
				({ emit: recordFor(String(room)) }) as unknown as ReturnType<typeof server.to>,
		);
		return events;
	};

	/** The number in every place a listing is loaded from: detail, list, search by distance, Favoriten, profile */
	const favoriteCounts = async (id: string, token: string) => {
		const lists = [
			"/listings",
			`/listings?place=${place.slug}&sort=nearest`,
			"/saved-listings",
			`/users/${owner.id}/listings`,
		];
		const detail = await api().get(`/listings/${id}`).expect(200);
		const counts = [(detail.body as ListingResponse).favoriteCount];

		for (const list of lists) {
			const response = await api()
				.get(list)
				.set("Authorization", `Bearer ${token}`)
				.expect(200);
			const { data } = response.body as PaginatedListingsResponse;
			counts.push(...data.filter((item) => item.id === id).map((item) => item.favoriteCount));
		}
		return counts;
	};

	const createListing = (title: string, endInDays = 7, status = ListingStatus.ACTIVE) =>
		listings.save(
			listings.create({
				title,
				description: "Saved listings test",
				type: ListingType.GIVEAWAY,
				status,
				owner,
				placeId: place.id,
				endDate: endOfDay(shiftDay(getBerlinDay(), { days: endInDays })),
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
		savedListings = dataSource.getRepository(SavedListing);
		place = await dataSource
			.getRepository(Place)
			.findOneOrFail({ where: { postalCode: Not(IsNull()) } });
	});

	beforeEach(async () => {
		await dataSource.query('TRUNCATE "messages", "chats", "listings", "users" CASCADE');
		resetRateLimits(app);
		ownerToken = await register("anna_owner");
		saverToken = await register("bernd_saver");
		owner = await dataSource.getRepository(User).findOneByOrFail({ username: "anna_owner" });
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	afterAll(async () => {
		await app.close();
	});

	it("saves and unsaves a listing, also when done twice", async () => {
		const listing = await createListing("Tomaten");

		await save(listing.id, saverToken).expect(204);
		await save(listing.id, saverToken).expect(204);
		expect(await savedIds(saverToken)).toEqual([listing.id]);

		await unsave(listing.id, saverToken).expect(204);
		await unsave(listing.id, saverToken).expect(204);
		expect(await savedIds(saverToken)).toEqual([]);
	});

	it("needs a login", async () => {
		const listing = await createListing("Tomaten");

		await api().put(`/saved-listings/${listing.id}`).expect(401);
		await api().delete(`/saved-listings/${listing.id}`).expect(401);
		await api().get("/saved-listings").expect(401);
		await api().get("/saved-listings/ids").expect(401);
	});

	it("doesn't save unknown or own listings", async () => {
		const listing = await createListing("Tomaten");

		await save(UNKNOWN_ID, saverToken).expect(404);
		await save(listing.id, ownerToken).expect(400);
		expect(await savedIds(ownerToken)).toEqual([]);
	});

	it("lists the newest saved first, not the newest created", async () => {
		const older = await createListing("Älter, zuletzt gemerkt");
		const newer = await createListing("Neuer, zuerst gemerkt");

		await save(newer.id, saverToken).expect(204);
		await save(older.id, saverToken).expect(204);

		expect(await savedTitles(saverToken)).toEqual([
			"Älter, zuletzt gemerkt",
			"Neuer, zuerst gemerkt",
		]);
	});

	it("sorts running listings by end date, then expired ones most recently ended first", async () => {
		const endedLongAgo = await createListing("Lange abgelaufen", -10);
		const endedRecently = await createListing("Gerade abgelaufen", -3);
		const later = await createListing("Endet später", 10);
		const soon = await createListing("Endet bald", 1);

		// Saved in an order that differs from the result, the newest saved and the plain end dates
		for (const listing of [endedRecently, soon, endedLongAgo, later]) {
			await save(listing.id, saverToken).expect(204);
		}

		expect(await savedTitles(saverToken, "?sort=endingSoon")).toEqual([
			"Endet bald",
			"Endet später",
			"Gerade abgelaufen",
			"Lange abgelaufen",
		]);
	});

	it("leaves out pending listings but keeps reserved and deactivated ones", async () => {
		const reserved = await createListing("Reserviert", 7, ListingStatus.RESERVED);
		const deactivated = await createListing("Deaktiviert", 7, ListingStatus.DEACTIVATED);
		const pending = await createListing("Wartet", 7, ListingStatus.PENDING);

		for (const listing of [reserved, deactivated, pending]) {
			await save(listing.id, saverToken).expect(204);
		}

		expect(await savedTitles(saverToken)).toEqual(["Deaktiviert", "Reserviert"]);
	});

	it("filters by type", async () => {
		const giveaway = await createListing("Verschenken");
		const swap = await createListing("Tauschen");
		await listings.update(swap.id, { type: ListingType.SWAP });

		await save(giveaway.id, saverToken).expect(204);
		await save(swap.id, saverToken).expect(204);

		expect(await savedTitles(saverToken, "?type=swap")).toEqual(["Tauschen"]);
	});

	it("counts how many users saved a listing, the same in every list", async () => {
		const listing = await createListing("Tomaten");
		const other = await createListing("Kürbis");
		const secondToken = await register("clara_saver");
		await save(listing.id, saverToken).expect(204);
		await save(other.id, saverToken).expect(204);
		expect(await favoriteCounts(listing.id, saverToken)).toEqual([1, 1, 1, 1, 1]);

		await save(listing.id, secondToken).expect(204);
		expect(await favoriteCounts(listing.id, saverToken)).toEqual([2, 2, 2, 2, 2]);

		// A deleted account no longer counts
		await dataSource.getRepository(User).delete({ username: "clara_saver" });
		expect(await favoriteCounts(listing.id, saverToken)).toEqual([1, 1, 1, 1, 1]);
	});

	it("returns the number after creating a listing and changing its status", async () => {
		const created = await api()
			.post("/listings")
			.set("Authorization", `Bearer ${ownerToken}`)
			.send({ title: "Tomaten", description: "Frisch", type: "giveaway", placeId: place.id })
			.expect(201);
		const { id, favoriteCount } = created.body as ListingResponse;
		expect(favoriteCount).toBe(0);

		await save(id, saverToken).expect(204);
		const changed = await api()
			.patch(`/listings/${id}/status`)
			.set("Authorization", `Bearer ${ownerToken}`)
			.send({ status: "reserved" })
			.expect(200);
		expect((changed.body as ListingResponse).favoriteCount).toBe(1);
	});

	it("tells the user's devices about the heart, then everyone about the number", async () => {
		const listing = await createListing("Tomaten");
		const saver = await dataSource
			.getRepository(User)
			.findOneByOrFail({ username: "bernd_saver" });
		const events = recordSocketEvents();

		await save(listing.id, saverToken).expect(204);
		await unsave(listing.id, saverToken).expect(204);

		const listingId = listing.id;
		expect(events).toEqual([
			[`user:${saver.id}`, "favoriteChanged", { listingId, isFavorite: true }],
			["everyone", "favoriteCountChanged", { listingId, favoriteCount: 1 }],
			[`user:${saver.id}`, "favoriteChanged", { listingId, isFavorite: false }],
			["everyone", "favoriteCountChanged", { listingId, favoriteCount: 0 }],
		]);
	});

	it("sends nothing when saving or removing changes nothing", async () => {
		const listing = await createListing("Tomaten");
		await save(listing.id, saverToken).expect(204);
		const events = recordSocketEvents();

		await save(listing.id, saverToken).expect(204);
		await unsave(listing.id, ownerToken).expect(204);

		expect(events).toEqual([]);
	});

	it("removes saved entries with the listing or the user", async () => {
		const deleted = await createListing("Gelöscht");
		const kept = await createListing("Bleibt");
		await save(deleted.id, saverToken).expect(204);
		await save(kept.id, saverToken).expect(204);

		await api()
			.delete(`/listings/${deleted.id}`)
			.set("Authorization", `Bearer ${ownerToken}`)
			.expect(204);
		expect(await savedIds(saverToken)).toEqual([kept.id]);

		await dataSource.getRepository(User).delete({ username: "bernd_saver" });
		expect(await savedListings.count()).toBe(0);
	});
});

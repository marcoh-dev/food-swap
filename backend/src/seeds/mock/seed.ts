import { getBerlinDay, shiftDay } from "@food-swap/shared/dates";
import { endDateRules } from "@food-swap/shared/endDate";
import {
	PASSWORD_MAX_LENGTH,
	PASSWORD_MIN_LENGTH,
	PASSWORD_PATTERNS,
} from "@food-swap/shared/schemas/user";
import * as bcrypt from "bcrypt";
import { createHash } from "crypto";
import { EntityManager } from "typeorm";

import { mockChats } from "./chats.ts";
import { MockListing, mockListings } from "./listings.ts";
import { mockSavedListings } from "./savedListings.ts";
import { MOCK_USERNAME_PREFIX, MockUser, mockUsers } from "./users.ts";
import { berlinTime, endOfDay } from "../../common/utils/berlin-date.ts";
import { AppDataSource } from "../../data-source.ts";

// Seeds mock users, listings, chats and saved listings, or removes them again with --remove.
// Every row gets a fixed id derived from its key, so running the seed twice
// updates the existing rows and the removal only touches seeded rows.

const SALT_ROUNDS = 12;
const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;

type Places = Map<string, string>;
type Lookup = Map<string, string>;

function mockId(kind: string, key: string): string {
	const hex = createHash("sha1").update(`food-swap-mock:${kind}:${key}`).digest("hex");
	const variant = ((parseInt(hex.charAt(16), 16) & 0x3) | 0x8).toString(16);

	return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

// Replaces a leading `today` or `today-N` with the matching Berlin day.
function resolveDay(value: string, now: Date): string {
	const match = /^today(?:-(\d+))?/.exec(value);
	if (!match) return value;

	const day = shiftDay(getBerlinDay(now), { days: -Number(match[1] ?? 0) });
	return day + value.slice(match[0].length);
}

function createdAtOf(listing: MockListing, now: Date): string {
	return resolveDay(listing.createdAt, now);
}

function endDay(listing: MockListing, now: Date): string {
	if (listing.end.startsWith("+")) {
		return shiftDay(createdAtOf(listing, now).slice(0, 10), {
			days: Number(listing.end.slice(1)),
		});
	}
	return resolveDay(listing.end, now);
}

function registeredAtOf(user: MockUser, now: Date): Date {
	return berlinTime(resolveDay(user.createdAt, now));
}

// `+N HH:mm(:ss)` N days after the listing was created: when a message was sent or a listing saved.
function timeAfterCreation(listing: MockListing, at: string, now: Date): Date {
	const match = /^\+(\d+) (\d{2}:\d{2})(:\d{2})?$/.exec(at);
	if (!match) throw new Error(`Invalid time "${at}" (expected +N HH:mm)`);

	const day = shiftDay(createdAtOf(listing, now).slice(0, 10), { days: Number(match[1]) });
	const seconds = match[3] ? `${match[3]}.000` : "";
	return berlinTime(`${day} ${match[2]}${seconds}`);
}

function check(condition: boolean, message: string): void {
	if (!condition) throw new Error(message);
}

function checkPassword(password: string | undefined): string {
	check(
		password !== undefined &&
			password.length >= PASSWORD_MIN_LENGTH &&
			password.length <= PASSWORD_MAX_LENGTH,
		`Set SEED_PASSWORD to the password of the mock users (${PASSWORD_MIN_LENGTH}–${PASSWORD_MAX_LENGTH} characters).`,
	);
	const value = password as string;
	check(
		Object.values(PASSWORD_PATTERNS).every((pattern) => pattern.test(value)),
		"SEED_PASSWORD needs an uppercase and a lowercase letter, a number and a special character.",
	);
	return value;
}

async function loadLookups(manager: EntityManager) {
	const placeSlugs = [
		...new Set([
			...mockUsers.flatMap((user) => user.place ?? []),
			...mockListings.map((listing) => listing.place),
		]),
	];
	const places = await manager.query<{ id: string; slug: string }[]>(
		`SELECT "id", "slug" FROM "places" WHERE "slug" = ANY($1) AND "postal_code" IS NOT NULL`,
		[placeSlugs],
	);
	const categories = await manager.query<{ id: string; slug: string }[]>(
		`SELECT "id", "slug" FROM "categories"`,
	);
	const tags = await manager.query<{ id: string; slug: string }[]>(
		`SELECT "id", "slug" FROM "tags"`,
	);
	const toMap = (rows: { id: string; slug: string }[]): Lookup =>
		new Map(rows.map((row) => [row.slug, row.id]));

	return {
		places: toMap(places),
		categories: toMap(categories),
		tags: toMap(tags),
	};
}

function validate(now: Date, places: Places, categories: Lookup, tags: Lookup): void {
	const users = new Map(mockUsers.map((user) => [user.key, user]));
	const listings = new Map(mockListings.map((listing) => [listing.key, listing]));

	check(users.size === mockUsers.length, "Duplicate user key");
	check(listings.size === mockListings.length, "Duplicate listing key");

	for (const user of mockUsers) {
		const where = `User ${user.key}`;
		check(user.username.startsWith(MOCK_USERNAME_PREFIX), `${where}: username prefix`);
		check(
			user.username.length >= 5 && user.username.length <= 20,
			`${where}: username must have 5–20 characters`,
		);
		check((user.name?.length ?? 0) <= 100, `${where}: name too long`);
		check(!user.place || places.has(user.place), `${where}: unknown place ${user.place}`);
		check(registeredAtOf(user, now) < now, `${where}: created in the future`);
	}

	for (const listing of mockListings) {
		const where = `Listing ${listing.key}`;
		const owner = users.get(listing.owner);
		const createdAt = berlinTime(createdAtOf(listing, now));
		const createdDay = createdAtOf(listing, now).slice(0, 10);
		const lastDay = endDay(listing, now);
		const endDate = endOfDay(lastDay);

		check(owner !== undefined, `${where}: unknown owner ${listing.owner}`);
		check(
			registeredAtOf(owner!, now) < createdAt,
			`${where}: created before its owner registered`,
		);
		check(
			listing.title.trim() === listing.title && listing.title.length > 0,
			`${where}: title must be trimmed and not empty`,
		);
		check(listing.title.length <= 100, `${where}: title longer than 100`);
		check(
			listing.description.trim() === listing.description && listing.description.length > 0,
			`${where}: description must be trimmed and not empty`,
		);
		check(listing.description.length <= 2000, `${where}: description too long`);
		const images = listing.images ?? [];
		check(images.length <= 3, `${where}: more than 3 images`);
		check(new Set(images).size === images.length, `${where}: duplicate images`);
		for (const image of images) {
			check(
				image.startsWith("https://") && image.length <= 500,
				`${where}: invalid image URL ${image}`,
			);
		}
		check(places.has(listing.place), `${where}: unknown place ${listing.place}`);
		check(categories.has(listing.category), `${where}: unknown category`);
		check(new Set(listing.tags).size === listing.tags.length, `${where}: duplicate tags`);
		for (const tag of listing.tags) {
			check(tags.has(tag), `${where}: unknown tag ${tag}`);
		}
		check(
			["active", "reserved", "deactivated"].includes(listing.status),
			`${where}: invalid status`,
		);
		check(createdAt < now, `${where}: created in the future`);
		check(
			endDate.getTime() >= createdAt.getTime() + ONE_DAY_IN_MS,
			`${where}: has to last at least one day`,
		);
		check(
			lastDay <= shiftDay(createdDay, { months: endDateRules.maxMonths }),
			`${where}: ends more than ${endDateRules.maxMonths} months after creation`,
		);
	}

	const chatKeys = new Set<string>();
	const participants = new Set<string>();
	for (const chat of mockChats) {
		const where = `Chat ${chat.key}`;
		const listing = listings.get(chat.listing);
		const user = chat.user === null ? null : users.get(chat.user);

		check(!chatKeys.has(chat.key), `${where}: duplicate key`);
		chatKeys.add(chat.key);
		check(listing !== undefined, `${where}: unknown listing`);
		check(user !== undefined, `${where}: unknown user`);
		check(
			chat.user !== null || chat.messages.some((message) => message.from === "user"),
			`${where}: a deleted user needs a message`,
		);
		check(listing!.owner !== chat.user, `${where}: owner cannot chat with themself`);
		check(
			!participants.has(`${chat.listing}:${chat.user}`),
			`${where}: only one chat per listing and user`,
		);
		participants.add(`${chat.listing}:${chat.user}`);
		check(chat.messages.length > 0, `${where}: needs messages`);

		let previous = berlinTime(createdAtOf(listing!, now));
		const listingEnd = endOfDay(endDay(listing!, now));
		for (const message of chat.messages) {
			const sentAt = timeAfterCreation(listing!, message.at, now);
			check(
				message.content.trim() === message.content &&
					message.content.length > 0 &&
					message.content.length <= 2000,
				`${where}: invalid message content`,
			);
			check(sentAt > previous, `${where}: messages out of order at ${message.at}`);
			check(sentAt <= listingEnd, `${where}: message after the listing ended`);
			check(sentAt < now, `${where}: message in the future`);
			previous = sentAt;
		}
		check(
			user === null ||
				registeredAtOf(user!, now) < timeAfterCreation(listing!, chat.messages[0]!.at, now),
			`${where}: user wrote before registering`,
		);
	}

	const saved = new Set<string>();
	for (const entry of mockSavedListings) {
		const where = `Saved listing ${entry.user}:${entry.listing}`;
		const user = users.get(entry.user);
		const listing = listings.get(entry.listing);

		check(user !== undefined, `${where}: unknown user`);
		check(listing !== undefined, `${where}: unknown listing`);
		check(listing!.owner !== entry.user, `${where}: own listing`);
		check(!saved.has(`${entry.user}:${entry.listing}`), `${where}: saved twice`);
		saved.add(`${entry.user}:${entry.listing}`);

		const savedAt = timeAfterCreation(listing!, entry.at, now);
		check(savedAt > berlinTime(createdAtOf(listing!, now)), `${where}: saved before created`);
		check(savedAt > registeredAtOf(user!, now), `${where}: saved before registering`);
		check(savedAt <= endOfDay(endDay(listing!, now)), `${where}: saved after it ended`);
		check(savedAt < now, `${where}: saved in the future`);
	}
}

async function seed(): Promise<void> {
	const password = checkPassword(process.env.SEED_PASSWORD);
	const now = new Date();

	await AppDataSource.transaction(async (manager) => {
		const { places, categories, tags } = await loadLookups(manager);
		validate(now, places, categories, tags);

		const userIds = new Map(mockUsers.map((user) => [user.key, mockId("user", user.key)]));
		const taken = await manager.query<{ username: string }[]>(
			`SELECT "username" FROM "users" WHERE "username" = ANY($1) AND NOT ("id" = ANY($2))`,
			[mockUsers.map((user) => user.username), [...userIds.values()]],
		);
		check(
			taken.length === 0,
			`Usernames already taken by real users: ${taken.map((row) => row.username).join(", ")}`,
		);

		const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
		for (const user of mockUsers) {
			const createdAt = registeredAtOf(user, now);
			await manager.query(
				`INSERT INTO "users" ("id", "username", "passwordHash", "name", "place_id", "createdAt", "updatedAt")
        VALUES ($1, $2, $3, $4, $5, $6, $6)
        ON CONFLICT ("id") DO UPDATE SET "username" = $2, "passwordHash" = $3, "name" = $4, "place_id" = $5, "createdAt" = $6, "updatedAt" = $6`,
				[
					userIds.get(user.key),
					user.username,
					passwordHash,
					user.name,
					user.place ? places.get(user.place) : null,
					createdAt,
				],
			);
		}

		const listingIds = new Map(
			mockListings.map((listing) => [listing.key, mockId("listing", listing.key)]),
		);
		for (const listing of mockListings) {
			const createdAt = berlinTime(createdAtOf(listing, now));
			const endDate = endOfDay(endDay(listing, now));
			// A status change happened a day after the listing went online.
			const updatedAt =
				listing.status === "active"
					? createdAt
					: new Date(
							Math.min(
								createdAt.getTime() + ONE_DAY_IN_MS,
								endDate.getTime(),
								now.getTime(),
							),
						);

			await manager.query(
				`INSERT INTO "listings" ("id", "title", "description", "type", "status", "ownerId", "category_id", "place_id", "createdAt", "endDate", "updatedAt")
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        ON CONFLICT ("id") DO UPDATE SET "title" = $2, "description" = $3, "type" = $4, "status" = $5, "ownerId" = $6, "category_id" = $7, "place_id" = $8, "createdAt" = $9, "endDate" = $10, "updatedAt" = $11`,
				[
					listingIds.get(listing.key),
					listing.title,
					listing.description,
					listing.type,
					listing.status,
					userIds.get(listing.owner),
					categories.get(listing.category),
					places.get(listing.place),
					createdAt,
					endDate,
					updatedAt,
				],
			);
		}

		await manager.query(`DELETE FROM "listing_tags" WHERE "listing_id" = ANY($1)`, [
			[...listingIds.values()],
		]);
		for (const listing of mockListings) {
			for (const tag of listing.tags) {
				await manager.query(
					`INSERT INTO "listing_tags" ("listing_id", "tag_id") VALUES ($1, $2)`,
					[listingIds.get(listing.key), tags.get(tag)],
				);
			}
		}

		// Photos added or removed in the app are reset as well
		await manager.query(`DELETE FROM "listing_images" WHERE "listing_id" = ANY($1)`, [
			[...listingIds.values()],
		]);
		for (const listing of mockListings) {
			for (const [position, url] of (listing.images ?? []).entries()) {
				await manager.query(
					`INSERT INTO "listing_images" ("listing_id", "position", "url") VALUES ($1, $2, $3)`,
					[listingIds.get(listing.key), position, url],
				);
			}
		}

		const chatIds = mockChats.map((chat) => mockId("chat", chat.key));
		await manager.query(`DELETE FROM "messages" WHERE "chatId" = ANY($1)`, [chatIds]);
		for (const chat of mockChats) {
			const chatId = mockId("chat", chat.key);
			const listing = mockListings.find(({ key }) => key === chat.listing)!;
			const ownerId = userIds.get(listing.owner);
			// A deleted account or listing leaves the chat without it, like the foreign keys do
			const userId = chat.user === null ? null : userIds.get(chat.user);
			const listingId = chat.listingDeleted ? null : listingIds.get(chat.listing);
			const sentAt = chat.messages.map((message) =>
				timeAfterCreation(listing, message.at, now),
			);
			const lastMessageAt = sentAt.at(-1);
			// The sender of the last message has read it; the other person only if not `unread`
			const lastFromOwner = chat.messages.at(-1)!.from === "owner";
			const otherReadAt = chat.unread ? null : lastMessageAt;
			const ownerLastReadAt = lastFromOwner ? lastMessageAt : otherReadAt;
			const userLastReadAt = lastFromOwner ? otherReadAt : lastMessageAt;

			await manager.query(
				`INSERT INTO "chats" ("id", "listingId", "ownerId", "userId", "deletedByOwner", "deletedByUser", "lastMessageAt", "createdAt", "ownerLastReadAt", "userLastReadAt")
        VALUES ($1, $2, $3, $4, false, false, $5, $6, $7, $8)
        ON CONFLICT ("id") DO UPDATE SET "listingId" = $2, "ownerId" = $3, "userId" = $4, "deletedByOwner" = false, "deletedByUser" = false, "lastMessageAt" = $5, "createdAt" = $6, "ownerLastReadAt" = $7, "userLastReadAt" = $8`,
				[
					chatId,
					listingId,
					ownerId,
					userId,
					lastMessageAt,
					sentAt[0],
					ownerLastReadAt,
					userLastReadAt,
				],
			);

			for (const [index, message] of chat.messages.entries()) {
				await manager.query(
					`INSERT INTO "messages" ("id", "chatId", "senderId", "content", "createdAt") VALUES ($1, $2, $3, $4, $5)`,
					[
						mockId("message", `${chat.key}:${index}`),
						chatId,
						message.from === "owner" ? ownerId : userId,
						message.content,
						sentAt[index],
					],
				);
			}
		}

		// Favoriten added or removed in the app are reset as well
		await manager.query(`DELETE FROM "saved_listings" WHERE "user_id" = ANY($1)`, [
			[...userIds.values()],
		]);
		for (const entry of mockSavedListings) {
			const listing = mockListings.find(({ key }) => key === entry.listing)!;
			await manager.query(
				`INSERT INTO "saved_listings" ("user_id", "listing_id", "createdAt") VALUES ($1, $2, $3)`,
				[
					userIds.get(entry.user),
					listingIds.get(entry.listing),
					timeAfterCreation(listing, entry.at, now),
				],
			);
		}
	});

	console.log(
		`Seeded ${mockUsers.length} users, ${mockListings.length} listings, ${mockChats.length} chats and ${mockSavedListings.length} saved listings.`,
	);
}

async function remove(): Promise<void> {
	const userIds = mockUsers.map((user) => mockId("user", user.key));
	const chatIds = mockChats.map((chat) => mockId("chat", chat.key));

	const [chats, users] = await AppDataSource.transaction(async (manager) => {
		// Messages cascade with their chat, listings and their tags with their owner.
		const [, deletedChats] = await manager.query<[unknown, number]>(
			`DELETE FROM "chats" WHERE "id" = ANY($1)`,
			[chatIds],
		);
		const [, deletedUsers] = await manager.query<[unknown, number]>(
			`DELETE FROM "users" WHERE "id" = ANY($1)`,
			[userIds],
		);
		return [deletedChats, deletedUsers];
	});

	console.log(`Removed ${users} mock users with their listings and ${chats} mock chats.`);
}

async function main(): Promise<void> {
	const shouldRemove = process.argv.includes("--remove");
	const database = new URL(process.env.DATABASE_URL ?? "");

	await AppDataSource.initialize();
	console.log(
		`${shouldRemove ? "Removing mock data from" : "Seeding mock data into"} ${database.host}${database.pathname}`,
	);

	try {
		await (shouldRemove ? remove() : seed());
	} finally {
		await AppDataSource.destroy();
	}
}

main().catch((error: unknown) => {
	console.error(error instanceof Error ? error.message : error);
	process.exit(1);
});

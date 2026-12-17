import {
	addMessageToCache,
	CHAT_LIST_QUERY_KEY,
	chatQueryKey,
	UNREAD_CHATS_COUNT_QUERY_KEY,
} from "@food-swap/shared/chat-cache";
import type { ChatDetail, ChatListItem, ChatMessage, CurrentUser } from "@food-swap/shared/types";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { AppState, type AppStateStatus } from "react-native";

import { CURRENT_USER_QUERY_KEY } from "@/api/auth";
import { fetchSocketTicket, listingChatQueryKey } from "@/api/chats";
import {
	FAVORITE_IDS_QUERY_KEY,
	FAVORITES_LIST_QUERY_KEY,
	TOGGLE_FAVORITE_MUTATION_KEY,
} from "@/api/favorites";
import { listingQueryKey } from "@/api/listings";
import { isUnauthorizedError } from "@/api/request";
import { connectChatSocket } from "@/lib/chatSocket";
import { createTestListing } from "@/test/fixtures";

type Listener = (payload?: unknown) => void;
type SendAuth = (data: object) => void;

// Collects the listeners from connectChatSocket, so the tests can send events
const mockSocket = {
	listeners: new Map<string, Listener>(),
	auth: undefined as ((send: SendAuth) => void) | undefined,
	on(event: string, listener: Listener) {
		this.listeners.set(event, listener);
	},
	connect: jest.fn(),
	disconnect: jest.fn(),
};

jest.mock("socket.io-client", () => ({ io: () => mockSocket }));
jest.mock("@/env", () => ({ getEnv: () => ({ EXPO_PUBLIC_API_URL: "http://api.test" }) }));
jest.mock("@/api/chats", () => ({
	...jest.requireActual<object>("@/api/chats"),
	fetchSocketTicket: jest.fn(),
}));
jest.mock("@/api/request", () => ({ isUnauthorizedError: jest.fn() }));

const ME = "user-me";
const OTHER = "user-other";

let messageCount = 0;

function message(chatId: string, senderId: string): ChatMessage {
	messageCount += 1;
	return {
		id: `message-${messageCount}`,
		chatId,
		senderId,
		content: `Nachricht ${messageCount}`,
		createdAt: new Date(Date.UTC(2026, 10, 20, 12, 0, messageCount)).toISOString(),
	};
}

function chatItem(id: string): ChatListItem {
	return {
		id,
		listingTitle: "Äpfel",
		otherName: "Anna",
		lastMessage: null,
		lastMessageAt: "2026-11-20T10:00:00.000Z",
		unread: false,
	};
}

function chatDetail(id: string, messages: ChatMessage[] = []): ChatDetail {
	return {
		id,
		listingId: "listing-1",
		listingTitle: "Äpfel",
		otherName: "Anna",
		canReply: true,
		messages,
	};
}

function emit(event: string, payload?: unknown) {
	mockSocket.listeners.get(event)?.(payload);
}

// Lets the awaited calls in the event handlers finish
function flush() {
	return new Promise((resolve) => setTimeout(resolve, 0));
}

// What socket.io does before each connection attempt: asks for the auth data
async function authenticate() {
	const send = jest.fn<SendAuth>();
	mockSocket.auth?.(send);
	await flush();
	return send;
}

function changeAppState(state: AppStateStatus) {
	const listener = jest.mocked(AppState.addEventListener).mock.calls.at(-1)?.[1];
	listener?.(state);
}

let queryClient: QueryClient;
let disconnect: () => void;
const onSessionEnded = jest.fn();

const chats = () => queryClient.getQueryData<ChatListItem[]>(CHAT_LIST_QUERY_KEY);
const isOutdated = (queryKey: readonly unknown[]) =>
	queryClient.getQueryState(queryKey)?.isInvalidated;

beforeEach(() => {
	jest.clearAllMocks();
	mockSocket.listeners.clear();
	// React Native's mock has no real state
	AppState.currentState = "active";
	queryClient = new QueryClient();
	queryClient.setQueryData<CurrentUser>(CURRENT_USER_QUERY_KEY, {
		id: ME,
		username: "me",
		name: null,
	});
	queryClient.setQueryData(CHAT_LIST_QUERY_KEY, [chatItem("chat-1"), chatItem("chat-2")]);
	queryClient.setQueryData(UNREAD_CHATS_COUNT_QUERY_KEY, 0);
	queryClient.setQueryData(listingChatQueryKey("listing-1"), { chatId: null, hidden: false });
	disconnect = connectChatSocket(queryClient, onSessionEnded);
});

afterEach(() => {
	disconnect();
	queryClient.clear();
});

describe("newMessage", () => {
	it("marks a message from the other user as unread, moves the chat to the top and reloads the unread count", async () => {
		emit("newMessage", message("chat-2", OTHER));
		await flush();

		expect(chats()?.map(({ id, unread }) => ({ id, unread }))).toEqual([
			{ id: "chat-2", unread: true },
			{ id: "chat-1", unread: false },
		]);
		expect(isOutdated(UNREAD_CHATS_COUNT_QUERY_KEY)).toBe(true);
		expect(isOutdated(CHAT_LIST_QUERY_KEY)).toBe(false);
	});

	it("doesn't mark own messages as unread", async () => {
		emit("newMessage", message("chat-2", ME));
		await flush();

		expect(chats()?.[0]).toMatchObject({ id: "chat-2", unread: false });
		expect(isOutdated(UNREAD_CHATS_COUNT_QUERY_KEY)).toBe(false);
	});

	it("reloads the chat list and the listings' chat status when the chat is not in the list yet", async () => {
		emit("newMessage", message("chat-new", OTHER));
		await flush();

		expect(isOutdated(CHAT_LIST_QUERY_KEY)).toBe(true);
		expect(isOutdated(listingChatQueryKey("listing-1"))).toBe(true);
	});

	it("shows an own reply only once when the socket sends it back", async () => {
		const reply = message("chat-1", ME);
		queryClient.setQueryData(chatQueryKey("chat-1"), chatDetail("chat-1"));
		// What useSendReply does with the server's answer
		addMessageToCache(queryClient, reply, { unread: false });

		emit("newMessage", reply);
		await flush();

		expect(queryClient.getQueryData<ChatDetail>(chatQueryKey("chat-1"))?.messages).toEqual([
			reply,
		]);
	});
});

describe("chatRead", () => {
	it("marks the chat as read and reloads the unread count", () => {
		queryClient.setQueryData(CHAT_LIST_QUERY_KEY, [{ ...chatItem("chat-1"), unread: true }]);

		emit("chatRead", { chatId: "chat-1" });

		expect(chats()?.[0]?.unread).toBe(false);
		expect(isOutdated(UNREAD_CHATS_COUNT_QUERY_KEY)).toBe(true);
	});
});

describe("chatRemoved", () => {
	it("removes the chat and reloads the open conversation and the listings' chat status", () => {
		queryClient.setQueryData(chatQueryKey("chat-1"), chatDetail("chat-1"));

		emit("chatRemoved", { chatId: "chat-1" });

		expect(chats()?.map(({ id }) => id)).toEqual(["chat-2"]);
		expect(isOutdated(UNREAD_CHATS_COUNT_QUERY_KEY)).toBe(true);
		expect(isOutdated(chatQueryKey("chat-1"))).toBe(true);
		expect(isOutdated(listingChatQueryKey("listing-1"))).toBe(true);
	});
});

describe("reconnect", () => {
	it("doesn't reload anything on the first connect", () => {
		emit("connect");

		expect(isOutdated(CHAT_LIST_QUERY_KEY)).toBe(false);
	});

	it("reloads all chat data after reconnecting", () => {
		emit("connect");
		emit("disconnect", "transport close");
		emit("connect");

		expect(isOutdated(CHAT_LIST_QUERY_KEY)).toBe(true);
		expect(isOutdated(UNREAD_CHATS_COUNT_QUERY_KEY)).toBe(true);
	});
});

describe("ticket and server disconnect", () => {
	it("sends a fresh ticket with each connection attempt", async () => {
		jest.mocked(fetchSocketTicket).mockResolvedValueOnce({ ticket: "ticket-1" });
		jest.mocked(fetchSocketTicket).mockResolvedValueOnce({ ticket: "ticket-2" });

		expect(await authenticate()).toHaveBeenCalledWith({ ticket: "ticket-1" });
		expect(await authenticate()).toHaveBeenCalledWith({ ticket: "ticket-2" });
	});

	it("ends the session once when the server ends the connection", () => {
		emit("disconnect", "io server disconnect");
		emit("disconnect", "io server disconnect");

		expect(onSessionEnded).toHaveBeenCalledTimes(1);
	});

	it("ends the session when the ticket was refused because the login is no longer valid", async () => {
		jest.mocked(fetchSocketTicket).mockRejectedValue(new Error("401"));
		jest.mocked(isUnauthorizedError).mockReturnValue(true);

		expect(await authenticate()).toHaveBeenCalledWith({});
		emit("disconnect", "io server disconnect");

		expect(onSessionEnded).toHaveBeenCalledTimes(1);
	});

	it("keeps the session when getting the ticket failed for another reason", async () => {
		jest.mocked(fetchSocketTicket).mockRejectedValue(new Error("500"));
		jest.mocked(isUnauthorizedError).mockReturnValue(false);

		await authenticate();
		emit("disconnect", "io server disconnect");

		expect(onSessionEnded).not.toHaveBeenCalled();
	});

	it("keeps the session when the connection drops for other reasons", () => {
		emit("disconnect", "transport close");

		expect(onSessionEnded).not.toHaveBeenCalled();
	});
});

describe("favourites", () => {
	const FAVORITES_KEY = [...FAVORITES_LIST_QUERY_KEY, { sort: "newest" }];
	const favoriteIds = () => queryClient.getQueryData(FAVORITE_IDS_QUERY_KEY);

	/** A tap on the tomato whose request never ends */
	const startSaving = (listingId: string) =>
		void new MutationObserver(queryClient, {
			mutationKey: TOGGLE_FAVORITE_MUTATION_KEY,
			mutationFn: () => new Promise<void>(() => {}),
		}).mutate({ listingId, isFavorite: false } as never);

	beforeEach(() => {
		queryClient.setQueryData(FAVORITE_IDS_QUERY_KEY, ["listing-1"]);
		queryClient.setQueryData(FAVORITES_KEY, { pages: [], pageParams: [] });
	});

	it("takes over a change from another device and reloads the Favoriten", () => {
		emit("favoriteChanged", { listingId: "listing-2", isFavorite: true });
		expect(favoriteIds()).toEqual(["listing-1", "listing-2"]);
		expect(isOutdated(FAVORITES_KEY)).toBe(true);

		emit("favoriteChanged", { listingId: "listing-1", isFavorite: false });
		expect(favoriteIds()).toEqual(["listing-2"]);
	});

	it("keeps the tomato while a tap on this listing is still being saved", () => {
		startSaving("listing-1");

		emit("favoriteChanged", { listingId: "listing-1", isFavorite: false });
		emit("favoriteChanged", { listingId: "listing-2", isFavorite: true });

		expect(favoriteIds()).toEqual(["listing-1", "listing-2"]);
	});

	it("shows the new number of saves", () => {
		const listing = createTestListing({ id: "listing-1", favoriteCount: 3 });
		queryClient.setQueryData(listingQueryKey("listing-1"), listing);

		emit("favoriteCountChanged", { listingId: "listing-1", favoriteCount: 10 });

		expect(queryClient.getQueryData(listingQueryKey("listing-1"))).toEqual({
			...listing,
			favoriteCount: 10,
		});
	});
});

describe("app state", () => {
	it("disconnects in the background and connects again in the foreground", () => {
		changeAppState("background");
		expect(mockSocket.disconnect).toHaveBeenCalledTimes(1);

		changeAppState("active");
		expect(mockSocket.connect).toHaveBeenCalledTimes(2);
	});

	it("stays connected while iOS is briefly inactive", () => {
		changeAppState("inactive");

		expect(mockSocket.disconnect).not.toHaveBeenCalled();
	});

	it("doesn't connect when it starts in the background", () => {
		disconnect();
		jest.clearAllMocks();
		AppState.currentState = "background";

		disconnect = connectChatSocket(queryClient, onSessionEnded);

		expect(mockSocket.connect).not.toHaveBeenCalled();
	});
});

import { beforeEach, describe, expect, it, vi } from "vitest";

import { getChatAction, replyToChatAction, startChatAction } from "@/app/chats/actions";
import { ApiError, getChat, replyToChat, startChat } from "@/lib/chats.service";

vi.mock("@/lib/chats.service", () => ({
	ApiError: class extends Error {
		status: number;
		constructor(status: number, message: string) {
			super(message);
			this.status = status;
		}
	},
	deleteChat: vi.fn(),
	getChat: vi.fn(),
	getChats: vi.fn(),
	getUnreadChatsCount: vi.fn(),
	markChatRead: vi.fn(),
	replyToChat: vi.fn(),
	startChat: vi.fn(),
}));

const CHAT_ID = "0b6c3f1e-8a52-4c1d-9f3e-2a7b5d9c4e10";

beforeEach(() => {
	vi.clearAllMocks();
});

describe("getChatAction", () => {
	it("returns null for an invalid id without asking the backend", async () => {
		expect(await getChatAction("abc")).toEqual({ data: null });
		expect(getChat).not.toHaveBeenCalled();
	});

	it("loads the chat for a valid id", async () => {
		const chat = {
			id: CHAT_ID,
			listingId: null,
			listingTitle: null,
			otherName: null,
			canReply: true,
			messages: [],
		};
		vi.mocked(getChat).mockResolvedValueOnce(chat);

		expect(await getChatAction(CHAT_ID)).toEqual({ data: chat });
		expect(getChat).toHaveBeenCalledWith(CHAT_ID);
	});

	it("returns null when the backend doesn't know the chat", async () => {
		vi.mocked(getChat).mockRejectedValueOnce(new ApiError(404, "Chat nicht gefunden"));

		expect(await getChatAction(CHAT_ID)).toEqual({ data: null });
	});
});

describe("startChatAction", () => {
	it("says the listing is gone", async () => {
		vi.mocked(startChat).mockRejectedValueOnce(new ApiError(404, "Listing not found"));

		expect(await startChatAction(CHAT_ID, "Hallo")).toEqual({
			error: "Angebot nicht gefunden",
		});
	});

	it("says you can't chat about your own listing", async () => {
		vi.mocked(startChat).mockRejectedValueOnce(new ApiError(403, "Own listing"));

		expect(await startChatAction(CHAT_ID, "Hallo")).toEqual({
			error: "Du kannst zu deinem eigenen Angebot keinen Chat starten.",
		});
	});
});

describe("replyToChatAction", () => {
	it("says the other person deleted their account", async () => {
		vi.mocked(replyToChat).mockRejectedValueOnce(new ApiError(403, "Account deleted"));

		expect(await replyToChatAction(CHAT_ID, "Hallo")).toEqual({
			error: "Die andere Person hat ihr Konto gelöscht. Du kannst nicht mehr antworten.",
		});
	});

	it("asks to log in again after a 401", async () => {
		vi.mocked(replyToChat).mockRejectedValueOnce(new ApiError(401, "Unauthorized"));

		expect(await replyToChatAction(CHAT_ID, "Hallo")).toEqual({
			error: "Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.",
		});
	});

	it("uses the send error for anything else", async () => {
		vi.mocked(replyToChat).mockRejectedValueOnce(new ApiError(500, "Internal server error"));

		expect(await replyToChatAction(CHAT_ID, "Hallo")).toEqual({
			error: "Die Nachricht konnte nicht gesendet werden. Versuche es nochmal.",
		});
	});
});

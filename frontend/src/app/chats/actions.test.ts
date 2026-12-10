import { beforeEach, describe, expect, it, vi } from "vitest";

import { getChatAction } from "@/app/chats/actions";
import { ApiError, getChat } from "@/lib/chats.service";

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

	it("returns the backend's text for a forbidden chat", async () => {
		vi.mocked(getChat).mockRejectedValueOnce(new ApiError(403, "Kein Zugriff"));

		expect(await getChatAction(CHAT_ID)).toEqual({ error: "Kein Zugriff" });
	});
});

import { beforeEach, describe, expect, it } from "@jest/globals";

import { clearChatDrafts, getChatDraft, listingDraftKey, setChatDraft } from "@/lib/chatDrafts";

beforeEach(() => clearChatDrafts());

describe("chat drafts", () => {
	it("keeps a draft per chat and per listing", () => {
		setChatDraft("chat-1", "Hallo Ole");
		setChatDraft(listingDraftKey("listing-1"), "Sind die Äpfel noch da?");

		expect(getChatDraft("chat-1")).toBe("Hallo Ole");
		expect(getChatDraft("chat-2")).toBe("");
		expect(getChatDraft(listingDraftKey("listing-1"))).toBe("Sind die Äpfel noch da?");
		expect(getChatDraft(listingDraftKey("listing-2"))).toBe("");
	});

	it("removes a draft when its text is empty", () => {
		setChatDraft("chat-1", "Hallo");
		setChatDraft("chat-1", "");

		expect(getChatDraft("chat-1")).toBe("");
	});

	it("clears all drafts", () => {
		setChatDraft("chat-1", "Hallo");
		setChatDraft(listingDraftKey("listing-1"), "Hi");

		clearChatDrafts();

		expect(getChatDraft("chat-1")).toBe("");
		expect(getChatDraft(listingDraftKey("listing-1"))).toBe("");
	});
});

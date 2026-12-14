import { describe, expect, it } from "vitest";

import { chatNotification } from "./chatNotification.ts";

describe("chatNotification", () => {
	const input = {
		senderName: "Tomate",
		listingTitle: "Zucchini",
		content: "Ist das noch da?",
	};

	it("names the sender and the listing", () => {
		expect(chatNotification(input)).toEqual({
			title: "Neue Nachricht von Tomate",
			body: "Zucchini: Ist das noch da?",
		});
	});

	it("says when the listing was deleted", () => {
		expect(chatNotification({ ...input, listingTitle: null }).body).toBe(
			"Gelöschtes Angebot: Ist das noch da?",
		);
	});

	it("keeps special characters as they are", () => {
		expect(chatNotification({ ...input, content: "Tomaten & <Gurken>" }).body).toBe(
			"Zucchini: Tomaten & <Gurken>",
		);
	});

	it("shortens long messages to 100 characters", () => {
		const { body } = chatNotification({ ...input, content: "a".repeat(150) });
		const preview = body.slice("Zucchini: ".length);

		expect(preview).toHaveLength(100);
		expect(preview.endsWith("…")).toBe(true);
	});
});

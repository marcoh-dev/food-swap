import { describe, expect, it } from "@jest/globals";

import { findFirstError } from "@/lib/formErrors";

const LABELS = { title: "Titel", categoryId: "Kategorie", endDate: "Verfügbar bis" };

describe("findFirstError", () => {
	it("returns the first field with an error in screen order, not in error order", () => {
		const errors: Partial<Record<keyof typeof LABELS, string>> = {
			endDate: "Bitte wähle ein Datum.",
			categoryId: "Bitte wähle eine Kategorie.",
		};

		expect(findFirstError(LABELS, (name) => errors[name])).toEqual({
			name: "categoryId",
			label: "Kategorie",
			error: "Bitte wähle eine Kategorie.",
		});
	});

	it("returns null without errors", () => {
		expect(findFirstError(LABELS, () => undefined)).toBeNull();
	});
});

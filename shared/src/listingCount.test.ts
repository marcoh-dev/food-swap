import { describe, expect, it } from "vitest";

import { formatListingCount, formatResultCount } from "./listingCount.ts";

describe("formatListingCount", () => {
	it("uses the singular for one listing", () => {
		expect(formatListingCount(1)).toBe("1 Angebot");
		expect(formatListingCount(0)).toBe("0 Angebote");
		expect(formatListingCount(16)).toBe("16 Angebote");
	});
});

describe("formatResultCount", () => {
	it("names only what was searched for", () => {
		expect(formatResultCount({ count: 3, term: "Tomate" })).toBe("3 Angebote für „Tomate“");
	});

	it("names term, category, place and radius", () => {
		expect(
			formatResultCount({
				count: 10,
				term: "Tomate",
				category: "Gemüse",
				place: "22301 Hamburg",
				radius: 5,
			}),
		).toBe("10 Angebote für „Tomate“ in der Kategorie „Gemüse“ in „22301 Hamburg“ (+5 km)");
	});
});

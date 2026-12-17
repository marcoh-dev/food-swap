import { describe, expect, it } from "vitest";

import { formatDistance, roundCoordinate } from "./places.ts";

describe("formatDistance", () => {
	it("rounds to whole kilometres", () => {
		expect(formatDistance(7.6)).toBe("≈ 8\u00a0km entfernt");
	});

	it("shows less than 1 km for nearby places and the searched place itself", () => {
		expect(formatDistance(0.4)).toBe("< 1\u00a0km entfernt");
		expect(formatDistance(0)).toBe("< 1\u00a0km entfernt");
	});
});

describe("roundCoordinate", () => {
	// 3 decimals, also for negative coordinates (west of Greenwich)
	it("rounds to 3 decimals", () => {
		expect(roundCoordinate(53.551086)).toBe(53.551);
		expect(roundCoordinate(-9.13953)).toBe(-9.14);
	});
});

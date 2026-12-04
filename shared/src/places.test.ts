import { describe, expect, it } from "vitest";

import { roundCoordinate } from "./places.ts";

describe("roundCoordinate", () => {
	// 3 decimals, also for negative coordinates (west of Greenwich)
	it("rounds to 3 decimals", () => {
		expect(roundCoordinate(53.551086)).toBe(53.551);
		expect(roundCoordinate(-9.13953)).toBe(-9.14);
	});
});

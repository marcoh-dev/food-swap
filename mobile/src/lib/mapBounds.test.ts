import { describe, expect, it } from "@jest/globals";
import type { LngLatBounds } from "@maplibre/maplibre-react-native";

import { isInsideBounds } from "@/lib/mapBounds";

// Germany: west, south, east, north (as on the map)
const GERMANY_BOUNDS: LngLatBounds = [5.87, 47.27, 15.04, 55.06];

describe("isInsideBounds", () => {
	it("is true for a position in Germany", () => {
		// Berlin
		expect(isInsideBounds(GERMANY_BOUNDS, 13.4, 52.52)).toBe(true);
	});

	it("is false for a position far away", () => {
		// Beijing
		expect(isInsideBounds(GERMANY_BOUNDS, 116.4, 39.9)).toBe(false);
	});

	it("is false just beyond each edge", () => {
		expect(isInsideBounds(GERMANY_BOUNDS, 5.86, 50)).toBe(false);
		expect(isInsideBounds(GERMANY_BOUNDS, 15.05, 50)).toBe(false);
		expect(isInsideBounds(GERMANY_BOUNDS, 10, 47.26)).toBe(false);
		expect(isInsideBounds(GERMANY_BOUNDS, 10, 55.07)).toBe(false);
	});

	it("includes the edges", () => {
		expect(isInsideBounds(GERMANY_BOUNDS, 5.87, 47.27)).toBe(true);
		expect(isInsideBounds(GERMANY_BOUNDS, 15.04, 55.06)).toBe(true);
	});
});

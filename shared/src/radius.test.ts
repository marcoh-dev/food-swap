import { describe, expect, it } from "vitest";

import { parseRadius, radiusLabel } from "./radius.ts";

describe("parseRadius", () => {
	it("accepts the radius steps", () => {
		expect(parseRadius("10")).toBe(10);
	});

	it("ignores other numbers, text and a missing value", () => {
		expect(parseRadius("7")).toBeUndefined();
		expect(parseRadius("zehn")).toBeUndefined();
		expect(parseRadius(undefined)).toBeUndefined();
	});
});

describe("radiusLabel", () => {
	it("shows the radius, or the whole area without one", () => {
		expect(radiusLabel(20)).toBe("+20 km");
		expect(radiusLabel(undefined)).toBe("Ganzes Gebiet");
	});
});

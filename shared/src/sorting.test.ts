import { describe, expect, it } from "vitest";

import { FAVORITES_SORT_LABELS, parseSort, SORT_LABELS, sortOptions } from "./sorting.ts";

describe("sortOptions", () => {
	it("offers sorting by distance only with a place", () => {
		expect(sortOptions(true)).toEqual(["newest", "endingSoon", "nearest"]);
		expect(sortOptions(false)).toEqual(["newest", "endingSoon"]);
	});
});

describe("parseSort", () => {
	it("accepts the list's options", () => {
		expect(parseSort("endingSoon", false)).toBe("endingSoon");
		expect(parseSort("nearest", true)).toBe("nearest");
	});

	it("falls back to the newest first for other values", () => {
		expect(parseSort("nearest", false)).toBe("newest");
		expect(parseSort("oldest", true)).toBe("newest");
		expect(parseSort(["endingSoon", "nearest"], true)).toBe("newest");
		expect(parseSort(undefined, true)).toBe("newest");
	});
});

describe("FAVORITES_SORT_LABELS", () => {
	it("calls the newest first the last saved and keeps the other names", () => {
		expect(FAVORITES_SORT_LABELS.newest).toBe("Zuletzt gemerkt");
		expect(FAVORITES_SORT_LABELS.endingSoon).toBe(SORT_LABELS.endingSoon);
	});
});

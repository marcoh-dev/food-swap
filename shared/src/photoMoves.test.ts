import { describe, expect, it } from "vitest";

import { movePhoto, photoMovedText, photoMovesFor } from "./photoMoves.ts";

describe("photoMovesFor", () => {
	it("offers only backward for the first photo", () => {
		expect(photoMovesFor(0, 3)).toEqual(["backward"]);
	});

	it("offers all moves for a photo in the middle", () => {
		expect(photoMovesFor(1, 3)).toEqual(["forward", "backward", "cover"]);
	});

	it("offers no backward for the last photo", () => {
		expect(photoMovesFor(2, 3)).toEqual(["forward", "cover"]);
	});

	it("offers nothing for a single photo", () => {
		expect(photoMovesFor(0, 1)).toEqual([]);
	});
});

describe("movePhoto", () => {
	it("moves a photo one place forward", () => {
		expect(movePhoto(["a", "b", "c"], 2, "forward")).toEqual({
			photos: ["a", "c", "b"],
			to: 1,
		});
	});

	it("moves a photo one place backward", () => {
		expect(movePhoto(["a", "b", "c"], 0, "backward")).toEqual({
			photos: ["b", "a", "c"],
			to: 1,
		});
	});

	it("makes a photo the cover and keeps the others in order", () => {
		expect(movePhoto(["a", "b", "c"], 2, "cover")).toEqual({ photos: ["c", "a", "b"], to: 0 });
	});
});

describe("photoMovedText", () => {
	it("counts the places from 1", () => {
		expect(photoMovedText(1, 0)).toBe("Foto 2 ist jetzt Foto 1");
	});
});

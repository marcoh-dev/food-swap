import { describe, expect, it } from "vitest";

import { checkChosenFiles, fitWithin } from "@/lib/photos";

function file(name: string, type: string) {
	return new File(["x"], name, { type });
}

describe("fitWithin", () => {
	it("shrinks a landscape photo to the longest side", () => {
		expect(fitWithin(4000, 3000, 1200)).toEqual({ width: 1200, height: 900 });
	});

	it("shrinks a portrait photo to the longest side", () => {
		expect(fitWithin(3000, 4000, 1200)).toEqual({ width: 900, height: 1200 });
	});

	it("keeps a small photo's size", () => {
		expect(fitWithin(800, 600, 1200)).toEqual({ width: 800, height: 600 });
	});
});

describe("checkChosenFiles", () => {
	const jpeg = file("a.jpg", "image/jpeg");
	const png = file("b.png", "image/png");
	const webp = file("c.webp", "image/webp");

	it("keeps allowed images without an error", () => {
		expect(checkChosenFiles([jpeg, png, webp], 3)).toEqual({
			files: [jpeg, png, webp],
			error: undefined,
		});
	});

	it("leaves out other file types", () => {
		const gif = file("d.gif", "image/gif");

		expect(checkChosenFiles([gif, jpeg], 3)).toEqual({
			files: [jpeg],
			error: "Nur JPEG-, PNG- oder WebP-Bilder sind erlaubt.",
		});
	});

	it("keeps only as many photos as there are free slots", () => {
		expect(checkChosenFiles([jpeg, png, webp], 2)).toEqual({
			files: [jpeg, png],
			error: "Du kannst maximal 3 Fotos hinzufügen.",
		});
	});
});

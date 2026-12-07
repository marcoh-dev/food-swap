import { expect, it } from "@jest/globals";

import { coordsForPostalCode } from "@/lib/plzCoords";

it("finds the centre of a known postal code", () => {
	expect(coordsForPostalCode("50667")).toEqual([50.939, 6.955]); // Köln
});

it("returns undefined for an unknown or missing postal code", () => {
	expect(coordsForPostalCode("00000")).toBeUndefined();
	expect(coordsForPostalCode(null)).toBeUndefined();
});

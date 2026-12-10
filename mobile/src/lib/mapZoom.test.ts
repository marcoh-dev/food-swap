import { describe, expect, it } from "@jest/globals";
import type { LngLatBounds } from "@maplibre/maplibre-react-native";

import { zoomToFit } from "@/lib/mapZoom";

const GERMANY: LngLatBounds = [5.87, 47.27, 15.04, 55.06];

describe("zoomToFit", () => {
	it("fits Germany into a phone's map", () => {
		expect(zoomToFit(GERMANY, 311, 393)).toBeCloseTo(4.47, 2);
	});

	it("zooms in one level for a map twice as big", () => {
		expect(zoomToFit(GERMANY, 622, 786)).toBeCloseTo(zoomToFit(GERMANY, 311, 393) + 1);
	});

	// Germany is taller than wide: in a wide map, the height decides
	it("fits the side that's tighter", () => {
		expect(zoomToFit(GERMANY, 1000, 393)).toBeCloseTo(zoomToFit(GERMANY, 311, 393));
	});

	it("shows the whole world at zoom 0 in a 512 point square", () => {
		expect(zoomToFit([-180, -85.0511, 180, 85.0511], 512, 512)).toBeCloseTo(0, 3);
	});
});

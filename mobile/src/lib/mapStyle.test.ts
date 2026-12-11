import { describe, expect, it } from "@jest/globals";
import type { StyleSpecification } from "@maplibre/maplibre-react-native";

import { customizeMapStyle } from "@/lib/mapStyle";

// The label expression of the OpenFreeMap styles
const LABEL = [
	"case",
	["has", "name:nonlatin"],
	["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
	["coalesce", ["get", "name_en"], ["get", "name"]],
];

const STYLE = {
	version: 8,
	sources: {},
	layers: [
		{ id: "background", type: "background", paint: { "background-color": "#45516E" } },
		{ id: "water", type: "fill", source: "openmaptiles", paint: { "fill-color": "#38435C" } },
		{
			id: "building",
			type: "fill",
			source: "openmaptiles",
			paint: { "fill-color": "#123456" },
		},
		{
			id: "highway_minor",
			type: "line",
			source: "openmaptiles",
			paint: { "line-color": "#456" },
		},
		{
			id: "highway_motorway_inner",
			type: "line",
			source: "openmaptiles",
			paint: { "line-color": "#ddd" },
		},
		{
			id: "label_state",
			type: "symbol",
			source: "openmaptiles",
			layout: { "text-field": LABEL },
		},
		{
			id: "place_city",
			type: "symbol",
			source: "openmaptiles",
			paint: { "text-color": "#abc" },
		},
		{
			id: "boundary_country_z5-",
			type: "line",
			source: "openmaptiles",
			"source-layer": "boundary",
			filter: ["==", ["get", "admin_level"], 2],
			paint: { "line-color": "#fff" },
		},
		{ id: "poi_r1", type: "symbol", source: "openmaptiles", layout: { "icon-image": "shop" } },
		{ id: "poi_transit", type: "symbol", source: "openmaptiles", layout: {} },
	],
} as unknown as StyleSpecification;

function layer(style: StyleSpecification, id: string) {
	return style.layers.find((candidate) => candidate.id === id) as {
		filter?: unknown;
		layout?: Record<string, unknown>;
		paint?: Record<string, unknown>;
	};
}

describe("customizeMapStyle", () => {
	it("labels with the German name, otherwise the local one", () => {
		const style = customizeMapStyle(STYLE);

		expect(layer(style, "label_state").layout?.["text-field"]).toEqual([
			"case",
			["has", "name:nonlatin"],
			["concat", ["get", "name:latin"], "\n", ["get", "name:nonlatin"]],
			["coalesce", ["get", "name:de"], ["get", "name"]],
		]);
	});

	it("hides the shop icons but keeps the stations", () => {
		const style = customizeMapStyle(STYLE);

		expect(layer(style, "poi_r1").layout).toEqual({ "icon-image": "shop", visibility: "none" });
		expect(layer(style, "poi_transit").layout?.visibility).toBeUndefined();
	});

	it("paints the dark map in the theme's hue, with darker water and subtle roads", () => {
		const style = customizeMapStyle(STYLE, true);

		expect(layer(style, "background").paint?.["background-color"]).toBe("#2c424a");
		expect(layer(style, "water").paint?.["fill-color"]).toBe("#122026");
		expect(layer(style, "highway_minor").paint?.["line-color"]).toBe("#4a6670");
		expect(layer(style, "building").paint?.["fill-color"]).toBe("#123456");
	});

	it("fades the dark map's motorways in while zooming in", () => {
		const style = customizeMapStyle(STYLE, true);

		expect(layer(style, "highway_motorway_inner").paint?.["line-opacity"]).toEqual([
			"interpolate",
			["linear"],
			["zoom"],
			6,
			0.3,
			10,
			1,
		]);
	});

	it("makes the dark map's place names bright", () => {
		const style = customizeMapStyle(STYLE, true);

		expect(layer(style, "place_city").paint).toEqual({
			"text-color": "#eef3f4",
			"text-halo-color": "#122026",
		});
	});

	it("draws the borders only on land, not in the sea", () => {
		for (const isDark of [false, true]) {
			const style = customizeMapStyle(STYLE, isDark);

			expect(layer(style, "boundary_country_z5-").filter).toEqual([
				"all",
				["==", ["get", "admin_level"], 2],
				["!=", ["get", "maritime"], 1],
			]);
		}
	});

	it("keeps the light map's colours", () => {
		const style = customizeMapStyle(STYLE);

		expect(layer(style, "background").paint?.["background-color"]).toBe("#45516E");
	});

	it("doesn't change the loaded style", () => {
		customizeMapStyle(STYLE, true);

		expect(layer(STYLE, "water").paint?.["fill-color"]).toBe("#38435C");
		expect(layer(STYLE, "poi_r1").layout?.visibility).toBeUndefined();
		expect(layer(STYLE, "boundary_country_z5-").filter).toEqual([
			"==",
			["get", "admin_level"],
			2,
		]);
	});
});

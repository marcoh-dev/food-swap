import type { StyleSpecification } from "@maplibre/maplibre-react-native";

export type MapScheme = "light" | "dark";

/** OpenFreeMap: liberty's warm cream fits the light theme, fiord's blue-grey the dark one. */
export const MAP_STYLE_URLS: Record<MapScheme, string> = {
	light: "https://tiles.openfreemap.org/styles/liberty",
	dark: "https://tiles.openfreemap.org/styles/fiord",
};

// The dark map in the hue of the app's dark theme (shared/theme.css), with more contrast than
// fiord: land like the cards, water darker than the app's background, green-teal parks, subtle
// roads and bright place names
const DARK_LAND = "#2c424a";
const DARK_WATER = "#122026";
const DARK_RESIDENTIAL = "#3e555e";
const DARK_GREEN = "#2f5a4f";
const DARK_ROAD = "#4a6670";
const DARK_ROAD_MAJOR = "#5f7c85";
const DARK_LABEL = "#eef3f4";
const DARK_LABEL_MINOR = "#c3d2d6";
const DARK_LABEL_HALO = "#122026";
// Like the dark lines in the light map: the country border clearly visible, the states' faint
const DARK_BORDER_COUNTRY = "#f4f8f9";
const DARK_BORDER_STATE = "#5f7c85";

// Roads fade in while zooming in: faint over all of Germany, full in a town
const ROAD_OPACITY = ["interpolate", ["linear"], ["zoom"], 6, 0.3, 10, 1];
const SUBTLE_ROAD_OPACITY = ["interpolate", ["linear"], ["zoom"], 6, 0.2, 10, 0.6];

// Paint changes per fiord layer
const DARK_PAINT: Record<string, Record<string, unknown>> = {
	background: { "background-color": DARK_LAND },
	road_area_pier: { "fill-color": DARK_LAND },
	water: { "fill-color": DARK_WATER },
	landuse_residential: { "fill-color": DARK_RESIDENTIAL },
	park: { "fill-color": DARK_GREEN, "fill-opacity": 0.7 },
	landcover_wood: { "fill-color": DARK_GREEN },
	highway_minor: { "line-color": DARK_ROAD },
	highway_major_subtle: { "line-color": DARK_ROAD, "line-opacity": SUBTLE_ROAD_OPACITY },
	highway_major_casing: { "line-color": DARK_ROAD_MAJOR },
	highway_major_inner: { "line-color": DARK_ROAD },
	highway_motorway_casing: { "line-color": DARK_ROAD_MAJOR, "line-opacity": ROAD_OPACITY },
	// fiord draws it light grey; now like the other main roads
	highway_motorway_inner: { "line-color": DARK_ROAD, "line-opacity": ROAD_OPACITY },
	highway_motorway_subtle: { "line-color": DARK_ROAD_MAJOR, "line-opacity": 0.3 },
	tunnel_motorway_casing: { "line-color": DARK_ROAD, "line-opacity": ROAD_OPACITY },
	tunnel_motorway_inner: { "line-color": DARK_LAND, "line-opacity": ROAD_OPACITY },
	"boundary_country_z0-4": { "line-color": DARK_BORDER_COUNTRY, "line-opacity": 1 },
	"boundary_country_z5-": { "line-color": DARK_BORDER_COUNTRY, "line-opacity": 1 },
	boundary_state: { "line-color": DARK_BORDER_STATE, "line-opacity": 0.7 },
	place_city_large: { "text-color": DARK_LABEL, "text-halo-color": DARK_LABEL_HALO },
	place_city: { "text-color": DARK_LABEL, "text-halo-color": DARK_LABEL_HALO },
	place_town: { "text-color": DARK_LABEL, "text-halo-color": DARK_LABEL_HALO },
	place_village: { "text-color": DARK_LABEL_MINOR, "text-halo-color": DARK_LABEL_HALO },
	place_suburb: { "text-color": DARK_LABEL_MINOR, "text-halo-color": DARK_LABEL_HALO },
	place_other: { "text-color": DARK_LABEL_MINOR, "text-halo-color": DARK_LABEL_HALO },
	place_state: { "text-color": DARK_LABEL_MINOR, "text-halo-color": DARK_LABEL_HALO },
	place_country_major: { "text-color": DARK_LABEL, "text-halo-color": DARK_LABEL_HALO },
	place_country_minor: { "text-color": DARK_LABEL, "text-halo-color": DARK_LABEL_HALO },
	place_country_other: { "text-color": DARK_LABEL, "text-halo-color": DARK_LABEL_HALO },
};

// The icons of shops, cafés and restaurants (liberty's points of interest by rank); the
// stations (poi_transit) stay for orientation
const HIDDEN_LAYERS = new Set(["poi_r1", "poi_r7", "poi_r20"]);

// Borders only on land: the tiles also have the borders in the sea (maritime). liberty leaves them
// out, fiord drew them as bright lines across the sea.
const NOT_MARITIME = ["!=", ["get", "maritime"], 1];

// The layer types differ in their layout and paint; these changes only set single properties
type EditableLayer = {
	id: string;
	type: string;
	"source-layer"?: string;
	filter?: unknown;
	layout?: Record<string, unknown>;
	paint?: Record<string, unknown>;
};

/**
 * The styles label with the English name first (`name_en`), so countries and states were
 * "Germany" and "Bavaria"; the tiles also have the German name.
 */
function withGermanNames(expression: unknown): unknown {
	if (!Array.isArray(expression)) return expression;
	if (expression[0] === "get" && expression[1] === "name_en") return ["get", "name:de"];
	return expression.map(withGermanNames);
}

/**
 * The OpenFreeMap style for FoodSwap: German names, no shop icons, borders only on land and, for
 * the dark map, colours in the app's dark theme. Returns a changed copy.
 */
export function customizeMapStyle(style: StyleSpecification, isDark = false): StyleSpecification {
	const customized = structuredClone(style);

	for (const layer of customized.layers as unknown as EditableLayer[]) {
		if (HIDDEN_LAYERS.has(layer.id)) {
			layer.layout = { ...layer.layout, visibility: "none" };
		}

		const textField = layer.layout?.["text-field"];
		if (textField !== undefined) {
			layer.layout = { ...layer.layout, "text-field": withGermanNames(textField) };
		}

		if (layer["source-layer"] === "boundary") {
			layer.filter = layer.filter ? ["all", layer.filter, NOT_MARITIME] : NOT_MARITIME;
		}

		const darkPaint = DARK_PAINT[layer.id];
		if (isDark && darkPaint) {
			layer.paint = { ...layer.paint, ...darkPaint };
		}
	}
	return customized;
}

/** Loads an OpenFreeMap style as JSON, so it can be changed before the map shows it. */
export async function fetchMapStyle(url: string, signal: AbortSignal) {
	const response = await fetch(url, { signal });
	if (!response.ok) throw new Error(`Map style failed to load (${response.status})`);
	return (await response.json()) as StyleSpecification;
}

/**
 * The map's sources with their pages, as in OpenFreeMap's attribution; listed in the sheet that
 * the map's credits open.
 */
export const MAP_SOURCES = [
	{ label: "OpenFreeMap", url: "https://openfreemap.org" },
	{ label: "© OpenMapTiles", url: "https://www.openmaptiles.org" },
	{ label: "© OpenStreetMap", url: "https://www.openstreetmap.org/copyright" },
];

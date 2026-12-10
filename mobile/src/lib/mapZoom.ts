import type { LngLatBounds } from "@maplibre/maplibre-react-native";

// MapLibre's whole world is 512 points wide at zoom 0; each zoom level doubles it
const WORLD_SIZE_AT_ZOOM_0 = 512;

// The Web Mercator projection: further north, the same latitude step takes more room
function mercatorY(latitude: number) {
	const radians = (latitude * Math.PI) / 180;
	return Math.log(Math.tan(Math.PI / 4 + radians / 2));
}

/**
 * The zoom at which `bounds` just fit into a map area of `width` × `height` points, like the
 * camera's start view with these bounds.
 */
export function zoomToFit([west, south, east, north]: LngLatBounds, width: number, height: number) {
	const boundsWidth = (east - west) / 360;
	const boundsHeight = (mercatorY(north) - mercatorY(south)) / (2 * Math.PI);
	const worldSize = Math.min(width / boundsWidth, height / boundsHeight);
	return Math.log2(worldSize / WORLD_SIZE_AT_ZOOM_0);
}

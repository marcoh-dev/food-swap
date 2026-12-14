import {
	GeoJSONSource,
	type GeoJSONSourceRef,
	Images,
	Layer,
	type LngLat,
} from "@maplibre/maplibre-react-native";
import { useMemo, useRef } from "react";

import type { MapMarker } from "@/hooks/useMapListings";
import { useThemeColor } from "@/hooks/useThemeColor";

// The image is as big as the selected tomato (44 × 39); the others are drawn smaller (34 × 30)
const IMAGES = { tomato: require("@/assets/images/tomato-marker.png") };
const SMALL_TOMATO_SCALE = 34 / 44;
// Tomatoes closer than this (in dp) are merged into one, so they don't overlap: a symbol layer draws
// all numbers above all tomatoes, and overlapping numbers couldn't be read
const MERGE_RADIUS = 30;

type Props = {
	markers: MapMarker[];
	selectedPostalCode: string | null;
	/** A tap on a tomato, with its postal code */
	onPress: (postalCode: string) => void;
	/** A tap on merged tomatoes: the map should zoom there, where they separate */
	onZoomTo: (center: LngLat, zoom: number) => void;
};

/**
 * The tomatoes drawn by the map itself. As views (Marker), Android moved them after the map on
 * every frame: they wobbled while zooming and made the page stutter while scrolling; iOS draws them
 * the same way, so both behave alike. Drawn tomatoes can't be focused by a screen reader one by one.
 * Overlapping tomatoes are merged into one with the sum of their offers.
 */
export function MapTomatoLayer({ markers, selectedPostalCode, onPress, onZoomTo }: Props) {
	const overlayForeground = useThemeColor("--overlay-foreground");
	const sourceRef = useRef<GeoJSONSourceRef>(null);
	const data = useMemo<GeoJSON.FeatureCollection<GeoJSON.Point>>(
		() => ({
			type: "FeatureCollection",
			features: markers.map((marker) => ({
				type: "Feature",
				geometry: { type: "Point", coordinates: [marker.lng, marker.lat] },
				properties: {
					postalCode: marker.postalCode,
					count: marker.listings.length,
					selected: marker.postalCode === selectedPostalCode,
				},
			})),
		}),
		[markers, selectedPostalCode],
	);

	return (
		<>
			<Images images={IMAGES} />
			<GeoJSONSource
				ref={sourceRef}
				id="tomatoes"
				data={data}
				cluster
				clusterRadius={MERGE_RADIUS}
				// A merged tomato's number: the offers of all its tomatoes
				clusterProperties={{ count: ["+", ["get", "count"]] }}
				onPress={(event) => {
					// The map's own onPress would close the preview again
					event.stopPropagation();
					const feature = event.nativeEvent.features[0];
					if (!feature) return;
					const { properties, geometry } = feature;
					if (properties?.cluster && geometry.type === "Point") {
						const [lng = 0, lat = 0] = geometry.coordinates;
						void sourceRef.current
							?.getClusterExpansionZoom(properties.cluster_id)
							.then((zoom) => onZoomTo([lng, lat], zoom));
						return;
					}
					if (typeof properties?.postalCode === "string") onPress(properties.postalCode);
				}}
			>
				<Layer
					id="tomatoes"
					type="symbol"
					layout={{
						"icon-image": "tomato",
						// Only the selected tomato has selected: true; merged ones don't have the property
						"icon-size": [
							"case",
							["==", ["get", "selected"], true],
							1,
							SMALL_TOMATO_SCALE,
						],
						"icon-allow-overlap": true,
						"icon-ignore-placement": true,
						// The selected tomato on top of the others
						"symbol-sort-key": ["case", ["==", ["get", "selected"], true], 1, 0],
						// Like in #179: a number only when several offers share the tomato
						"text-field": [
							"case",
							[">", ["get", "count"], 1],
							["to-string", ["get", "count"]],
							"",
						],
						// From OpenFreeMap's fonts, which both map styles load
						"text-font": ["Noto Sans Bold"],
						"text-size": 12,
						// On the tomato's red body, below the stem
						"text-offset": [
							"case",
							["==", ["get", "selected"], true],
							["literal", [0, 0.375]],
							["literal", [0, 0.3]],
						],
						"text-allow-overlap": true,
						"text-ignore-placement": true,
					}}
					paint={{ "text-color": overlayForeground }}
				/>
			</GeoJSONSource>
		</>
	);
}

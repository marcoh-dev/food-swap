import { formatListingCount } from "@food-swap/shared/listing-count";
import {
	Camera,
	type CameraRef,
	type LngLatBounds,
	Map,
	Marker,
	NativeUserLocation,
} from "@maplibre/maplibre-react-native";
import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	AccessibilityInfo,
	ActivityIndicator,
	type GestureResponderEvent,
	Linking,
	Platform,
	StyleSheet,
	View,
} from "react-native";

import { useListScrollLock } from "@/components/listings/ListScrollLock";
import { MapAttribution } from "@/components/listings/MapAttribution";
import { MapConsent } from "@/components/listings/MapConsent";
import { MapMarkerPreview } from "@/components/listings/MapMarkerPreview";
import { MapTomatoLayer } from "@/components/listings/MapTomatoLayer";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useMapConsent } from "@/hooks/useMapConsent";
import { useMapListings } from "@/hooks/useMapListings";
import { useMapStyle } from "@/hooks/useMapStyle";
import { useThemeColor } from "@/hooks/useThemeColor";
import { getCurrentCoords, type LocationError } from "@/lib/currentPlace";
import { isInsideBounds } from "@/lib/mapBounds";
import { zoomToFit } from "@/lib/mapZoom";

// Germany: west, south, east, north
const GERMANY_BOUNDS: LngLatBounds = [5.87, 47.27, 15.04, 55.06];
const GERMANY_PADDING = { top: 8, right: 8, bottom: 8, left: 8 };
// About a town with its surroundings
const LOCATED_ZOOM = 11;
// Germany is taller than wide: a map of 4 by 5 shows it almost across the whole width
const MAP_ASPECT_RATIO = 4 / 5;
// iOS: the logo's tomato as a marker (134 × 119); the selected one is bigger. Android draws them
// with MapTomatoLayer.
const TOMATO_SIZE = { width: 34, height: 30 };
const SELECTED_TOMATO_SIZE = { width: 44, height: 39 };
// How long after a tomato tap the map ignores its own tap
const MARKER_TAP_MS = 500;

/**
 * The offers on a map of Germany; "Meinen Standort zeigen" flies to the user's area. A tap on a
 * marker shows its offers at the bottom of the map.
 */
export function ListingsMap() {
	const { t } = useTranslation();
	const foreground = useThemeColor("--foreground");
	const cameraRef = useRef<CameraRef>(null);
	// When a tomato was last tapped: the map gets the same tap, and mustn't close the preview then
	const lastMarkerPressRef = useRef(0);
	const setScrollLocked = useListScrollLock();
	// The map's size, for the zoom at which all of Germany fits: zooming out stops there
	const [mapSize, setMapSize] = useState<{ width: number; height: number }>();
	const minZoom =
		mapSize &&
		zoomToFit(
			GERMANY_BOUNDS,
			mapSize.width - GERMANY_PADDING.left - GERMANY_PADDING.right,
			mapSize.height - GERMANY_PADDING.top - GERMANY_PADDING.bottom,
		);
	const { hasAgreed, agree } = useMapConsent();
	const { style: mapStyle, isUnavailable: isStyleUnavailable } = useMapStyle(hasAgreed);
	// MapLibre couldn't load the map; a later successful load (e.g. a new style) clears it
	const [hasMapFailed, setHasMapFailed] = useState(false);
	const [isMapLoaded, setIsMapLoaded] = useState(false);
	const { data: markers, isPending: areMarkersPending } = useMapListings();
	const isLoading =
		hasAgreed && !isStyleUnavailable && !hasMapFailed && (!isMapLoaded || areMarkersPending);
	const isEmpty = isMapLoaded && markers?.length === 0;
	// The postal code, not the marker: after reloading, the preview shows the marker's new offers
	// and closes if it's gone
	const [selectedPostalCode, setSelectedPostalCode] = useState<string | null>(null);
	const selectedMarker = markers?.find((marker) => marker.postalCode === selectedPostalCode);

	const [isLocating, setIsLocating] = useState(false);
	// The blue dot only once location access is allowed, so the map doesn't ask by itself
	const [showsUserLocation, setShowsUserLocation] = useState(false);
	// "outside": the position is outside Germany, where the map doesn't go
	const [locationError, setLocationError] = useState<LocationError | "outside" | null>(null);
	const locationErrorText =
		locationError === "blocked"
			? t("places.locationBlocked")
			: locationError === "failed"
				? // Not the place field's message: the map has no field to type a place into
					t("listings.map.locationFailed")
				: locationError === "outside"
					? t("listings.map.locationOutside")
					: null;

	useEffect(() => {
		if (locationErrorText) AccessibilityInfo.announceForAccessibility(locationErrorText);
	}, [locationErrorText]);

	async function showMyArea() {
		setIsLocating(true);
		setLocationError(null);
		const result = await getCurrentCoords();
		setIsLocating(false);

		if ("error" in result) {
			setLocationError(result.error);
			return;
		}
		const { longitude, latitude } = result.coords;
		// The map's centre can't leave Germany (maxBounds): it would stop at the edge, often in a
		// neighbouring country and without the user's position on screen
		if (!isInsideBounds(GERMANY_BOUNDS, longitude, latitude)) {
			setLocationError("outside");
			return;
		}
		setShowsUserLocation(true);
		cameraRef.current?.flyTo({ center: [longitude, latitude], zoom: LOCATED_ZOOM });
	}

	// Android: the list scrolls as soon as a finger moves up or down, even on the map, so the map
	// and the page both moved and the map hardly zoomed. While touched, the list holds still.
	// iOS gives the map the gesture by itself.
	const touchProps =
		Platform.OS === "android" && setScrollLocked
			? {
					onTouchStart: () => setScrollLocked(true),
					onTouchEnd: ({ nativeEvent }: GestureResponderEvent) => {
						// Pinching lifts one finger after the other: only the last one ends the touch
						if (nativeEvent.touches.length === 0) setScrollLocked(false);
					},
					onTouchCancel: () => setScrollLocked(false),
				}
			: undefined;

	function showGermany() {
		cameraRef.current?.fitBounds(GERMANY_BOUNDS, { padding: GERMANY_PADDING });
	}

	return (
		<View className="gap-2">
			<View
				// Muted while the map's style loads
				className="overflow-hidden rounded-xl border border-border bg-muted"
				style={{ aspectRatio: MAP_ASPECT_RATIO }}
				{...touchProps}
				onLayout={({ nativeEvent }) =>
					setMapSize({
						width: nativeEvent.layout.width,
						height: nativeEvent.layout.height,
					})
				}
			>
				{mapStyle && (
					<Map
						style={{ flex: 1 }}
						mapStyle={mapStyle}
						// Android: TextureView, so the rounded corners clip the map and it scrolls with the list
						androidView="texture"
						compass={false}
						touchRotate={false}
						touchPitch={false}
						// Our own credits instead (MapAttribution); the MapLibre logo isn't required
						attribution={false}
						logo={false}
						onDidFailLoadingMap={() => setHasMapFailed(true)}
						onDidFinishLoadingMap={() => {
							setHasMapFailed(false);
							setIsMapLoaded(true);
						}}
						// A tap on the map beside the tomatoes closes the preview
						onPress={() => {
							if (Date.now() - lastMarkerPressRef.current < MARKER_TAP_MS) return;
							setSelectedPostalCode(null);
						}}
					>
						<Camera
							ref={cameraRef}
							initialViewState={{ bounds: GERMANY_BOUNDS, padding: GERMANY_PADDING }}
							minZoom={minZoom}
							// The map's centre stays in Germany, so it can't be moved to another country
							maxBounds={GERMANY_BOUNDS}
						/>
						{Platform.OS === "android"
							? markers && (
									<MapTomatoLayer
										markers={markers}
										selectedPostalCode={selectedPostalCode}
										// A second tap on the same tomato closes the preview
										onPress={(postalCode) =>
											setSelectedPostalCode((selected) =>
												selected === postalCode ? null : postalCode,
											)
										}
										onZoomTo={(center, zoom) =>
											cameraRef.current?.flyTo({ center, zoom })
										}
									/>
								)
							: markers?.map((marker) => {
									const isSelected = marker.postalCode === selectedPostalCode;
									return (
										<Marker
											key={marker.postalCode}
											id={marker.postalCode}
											lngLat={[marker.lng, marker.lat]}
											// A second tap on the same marker closes the preview
											onPress={() => {
												lastMarkerPressRef.current = Date.now();
												setSelectedPostalCode(
													isSelected ? null : marker.postalCode,
												);
											}}
										>
											<View
												accessible
												accessibilityRole="button"
												accessibilityLabel={t("listings.map.markerLabel", {
													listings: formatListingCount(
														marker.listings.length,
													),
													postalCode: marker.postalCode,
												})}
												accessibilityState={{ selected: isSelected }}
												// The number on the tomato's red body, below the stem
												className="items-center justify-center pt-[20%]"
												style={
													isSelected ? SELECTED_TOMATO_SIZE : TOMATO_SIZE
												}
											>
												<Image
													source={require("@/assets/images/logo.svg")}
													contentFit="contain"
													style={StyleSheet.absoluteFill}
												/>
												{/* Like in #179: a number only when several offers share the tomato */}
												{marker.listings.length > 1 && (
													<Text className="font-semibold text-xs text-white">
														{marker.listings.length}
													</Text>
												)}
											</View>
										</Marker>
									);
								})}
						{showsUserLocation && <NativeUserLocation />}
					</Map>
				)}
				{isLoading && (
					<View
						pointerEvents="none"
						className="absolute inset-0 items-center justify-center"
					>
						<ActivityIndicator
							size="large"
							color={foreground}
							accessibilityLabel={t("listings.map.loading")}
						/>
					</View>
				)}
				{isEmpty && (
					<View pointerEvents="none" className="absolute inset-x-0 bottom-3 items-center">
						<View className="rounded-full bg-background/90 px-3 py-1 shadow-sm">
							<Text className="text-body-small text-foreground">
								{t("listings.empty")}
							</Text>
						</View>
					</View>
				)}
				{(isStyleUnavailable || hasMapFailed) && (
					<View className="absolute inset-0 items-center justify-center bg-muted p-6">
						<Text variant="muted" className="text-center">
							{t("listings.map.unavailable")}
						</Text>
					</View>
				)}
				{!hasAgreed && <MapConsent onAgree={agree} />}
				{/* The credits and buttons only with the map */}
				{hasAgreed && (
					<>
						{/* At the top, so the preview at the bottom doesn't cover it */}
						<MapAttribution />
						{selectedMarker && (
							// Only the preview takes touches; beside it, the map can still be dragged
							<View
								pointerEvents="box-none"
								className="absolute inset-x-2 bottom-2 items-center"
							>
								<MapMarkerPreview
									key={selectedMarker.postalCode}
									listings={selectedMarker.listings}
									onClose={() => setSelectedPostalCode(null)}
								/>
							</View>
						)}

						<View className="absolute top-2 right-2 gap-2">
							<Button
								variant="outline"
								size="icon"
								className="dark:bg-card-button"
								accessibilityLabel={t("listings.map.showMyLocation")}
								accessibilityState={{ busy: isLocating }}
								disabled={isLocating}
								onPress={() => void showMyArea()}
							>
								{isLocating ? (
									<ActivityIndicator size="small" color={foreground} />
								) : (
									<SymbolView
										name={{ ios: "location", android: "my_location" }}
										size={16}
										weight="light"
										tintColor={foreground}
									/>
								)}
							</Button>
							<Button
								variant="outline"
								size="icon"
								className="dark:bg-card-button"
								accessibilityLabel={t("listings.map.showGermany")}
								onPress={showGermany}
							>
								<SymbolView
									name={{ ios: "map", android: "map" }}
									size={16}
									weight="light"
									tintColor={foreground}
								/>
							</Button>
						</View>
					</>
				)}
			</View>
			{locationErrorText ? (
				<View className="items-start gap-2">
					<Text className="text-body-small text-destructive">{locationErrorText}</Text>
					{locationError === "blocked" ? (
						<Button
							variant="outline"
							size="sm"
							onPress={() => void Linking.openSettings()}
						>
							<Text>{t("common.openSettings")}</Text>
						</Button>
					) : null}
				</View>
			) : null}
		</View>
	);
}

import { LOCATION_FAILED_MESSAGE } from "@food-swap/shared/messages";
import {
	Camera,
	type CameraRef,
	type LngLatBounds,
	Map,
	Marker,
	NativeUserLocation,
} from "@maplibre/maplibre-react-native";
import { SymbolView } from "expo-symbols";
import { useEffect, useRef, useState } from "react";
import {
	AccessibilityInfo,
	ActivityIndicator,
	Linking,
	Pressable,
	ScrollView,
	View,
} from "react-native";

import { ListingMapPreview } from "@/components/listings/ListingMapPreview";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useMapListings } from "@/hooks/useMapListings";
import { useThemeColor } from "@/hooks/useThemeColor";
import { getCurrentCoords, type LocationError } from "@/lib/currentPlace";
import { formatListingCount } from "@/lib/listing";
import { cn } from "@/lib/utils";

// OpenFreeMap: free vector tiles from OpenStreetMap, no API key
const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
// Germany: west, south, east, north
const GERMANY_BOUNDS: LngLatBounds = [5.87, 47.27, 15.04, 55.06];
const GERMANY_PADDING = { top: 16, right: 16, bottom: 16, left: 16 };
// About a town with its surroundings
const LOCATED_ZOOM = 11;
const MAP_HEIGHT = 280;

const LOCATION_BLOCKED_MESSAGE =
	"Standortzugriff ist ausgeschaltet. Du kannst ihn in den Einstellungen erlauben.";

/**
 * The offers on a map of Germany; "Meinen Standort zeigen" flies to the user's area. A tap on a
 * marker shows its offers as small cards at the bottom of the map.
 */
export function ListingsMap() {
	const foreground = useThemeColor("--foreground");
	const cameraRef = useRef<CameraRef>(null);
	const { data: markers } = useMapListings();
	// The postal code, not the marker: after reloading, the preview shows the marker's new offers
	// and closes if it's gone
	const [selectedPostalCode, setSelectedPostalCode] = useState<string | null>(null);
	const selectedMarker = markers?.find((marker) => marker.postalCode === selectedPostalCode);
	// One offer gets the full width; several scroll sideways
	const singleListing =
		selectedMarker?.listings.length === 1 ? selectedMarker.listings[0] : undefined;
	const [isLocating, setIsLocating] = useState(false);
	// The blue dot only once location access is allowed, so the map doesn't ask by itself
	const [showsUserLocation, setShowsUserLocation] = useState(false);
	const [locationError, setLocationError] = useState<LocationError | null>(null);
	const locationErrorText =
		locationError === "blocked"
			? LOCATION_BLOCKED_MESSAGE
			: locationError === "failed"
				? LOCATION_FAILED_MESSAGE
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
		setShowsUserLocation(true);
		cameraRef.current?.flyTo({
			center: [result.coords.longitude, result.coords.latitude],
			zoom: LOCATED_ZOOM,
		});
	}

	return (
		<View className="gap-2">
			<View
				className="overflow-hidden rounded-xl border border-border"
				style={{ height: MAP_HEIGHT }}
			>
				<Map
					style={{ flex: 1 }}
					mapStyle={MAP_STYLE}
					compass={false}
					touchRotate={false}
					touchPitch={false}
					// At the top, so the preview at the bottom doesn't cover the OpenStreetMap credits
					attributionPosition={{ top: 8, left: 8 }}
					logo={false}
				>
					<Camera
						ref={cameraRef}
						initialViewState={{ bounds: GERMANY_BOUNDS, padding: GERMANY_PADDING }}
					/>
					{markers?.map((marker) => {
						const isSelected = marker.postalCode === selectedPostalCode;
						return (
							<Marker
								key={marker.postalCode}
								id={marker.postalCode}
								lngLat={[marker.lng, marker.lat]}
								// A second tap on the same marker closes the preview
								onPress={() =>
									setSelectedPostalCode(isSelected ? null : marker.postalCode)
								}
							>
								<View
									accessible
									accessibilityRole="button"
									accessibilityLabel={`${formatListingCount(marker.listings.length)} in ${marker.postalCode}`}
									accessibilityState={{ selected: isSelected }}
									className={cn(
										"h-7 min-w-7 items-center justify-center rounded-full border-2 px-1.5",
										isSelected
											? "border-primary bg-primary-foreground"
											: "border-primary-foreground bg-primary",
									)}
								>
									<Text
										className={cn(
											"font-semibold text-xs",
											isSelected ? "text-primary" : "text-primary-foreground",
										)}
									>
										{marker.listings.length}
									</Text>
								</View>
							</Marker>
						);
					})}
					{showsUserLocation && <NativeUserLocation />}
				</Map>
				{selectedMarker && (
					<View className="absolute inset-x-2 bottom-2 gap-1.5 rounded-lg bg-background p-2 shadow-sm">
						<View className="flex-row items-center justify-between px-1">
							<Text className="text-xs text-muted-foreground">
								{`${formatListingCount(selectedMarker.listings.length)} in ${selectedMarker.postalCode}`}
							</Text>
							<Pressable
								onPress={() => setSelectedPostalCode(null)}
								accessibilityRole="button"
								accessibilityLabel="Vorschau schließen"
								hitSlop={8}
							>
								<SymbolView
									name={{ ios: "xmark", android: "close" }}
									size={14}
									tintColor={foreground}
								/>
							</Pressable>
						</View>
						{singleListing ? (
							<ListingMapPreview listing={singleListing} />
						) : (
							<ScrollView
								horizontal
								showsHorizontalScrollIndicator={false}
								// Off, so a tap on the iOS status bar scrolls the list, see Carousel
								scrollsToTop={false}
								contentContainerClassName="gap-2"
							>
								{selectedMarker.listings.map((listing) => (
									<ListingMapPreview
										key={listing.id}
										listing={listing}
										className="w-60"
									/>
								))}
							</ScrollView>
						)}
					</View>
				)}
				<Button
					variant="outline"
					size="icon"
					className="absolute top-2 right-2 dark:bg-card-button"
					accessibilityLabel="Meinen Standort zeigen"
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
							<Text>Einstellungen öffnen</Text>
						</Button>
					) : null}
				</View>
			) : null}
		</View>
	);
}

import { formatListingCount } from "@food-swap/shared/listing-count";
import { formatPlace } from "@food-swap/shared/places";
import type { ListingResponse } from "@food-swap/shared/types";
import { SymbolView } from "expo-symbols";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, View } from "react-native";

import { ListingMapPreview } from "@/components/listings/ListingMapPreview";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useThemeColor } from "@/hooks/useThemeColor";

type Props = {
	listings: ListingResponse[];
	onClose: () => void;
};

/**
 * The offers of one map marker, one at a time; several are paged by swiping or with the arrows. A
 * new marker gets a new key, so it starts at its first offer.
 */
export function MapMarkerPreview({ listings, onClose }: Props) {
	const { t } = useTranslation();
	const foreground = useThemeColor("--foreground");
	const [index, setIndex] = useState(0);
	// After reloading, the marker can have fewer offers; then its last one shows
	const shownIndex = Math.min(index, listings.length - 1);
	const listing = listings[shownIndex];
	const hasSeveral = listings.length > 1;
	const pagesRef = useRef<FlatList<ListingResponse>>(null);
	// The width of one card between the arrows: a swipe moves by one card. Until it's measured, the
	// shown card stands alone, so the preview already has its height.
	const [pageWidth, setPageWidth] = useState(0);

	function showOffer(newIndex: number) {
		setIndex(newIndex);
		pagesRef.current?.scrollToOffset({ offset: newIndex * pageWidth, animated: true });
	}

	if (!listing) return null;

	return (
		<View className="w-full max-w-80 gap-1.5 rounded-lg bg-background p-2 shadow-sm">
			<View className="flex-row items-center justify-between px-1">
				<Text className="text-xs text-muted-foreground">
					{/* The shown offer's place: villages sharing a postal code have different names */}
					{t("listings.map.previewPlace", {
						listing: hasSeveral
							? t("listings.map.previewOf", {
									index: shownIndex + 1,
									count: listings.length,
								})
							: formatListingCount(1),
						place: formatPlace(listing.place),
					})}
				</Text>
				<Pressable
					onPress={onClose}
					accessibilityRole="button"
					accessibilityLabel={t("listings.map.closePreview")}
					hitSlop={8}
				>
					<SymbolView
						name={{ ios: "xmark", android: "close" }}
						size={14}
						tintColor={foreground}
					/>
				</Pressable>
			</View>
			<View className="flex-row items-center gap-1.5">
				{hasSeveral && (
					<Button
						variant="ghost"
						size="icon"
						accessibilityLabel={t("listings.map.previous")}
						disabled={shownIndex === 0}
						className="w-8"
						onPress={() => showOffer(shownIndex - 1)}
					>
						<SymbolView
							name={{ ios: "chevron.left", android: "chevron_left" }}
							size={16}
							tintColor={foreground}
						/>
					</Button>
				)}
				{hasSeveral ? (
					<View
						testID="map-preview-cards"
						className="flex-1"
						onLayout={(event) => setPageWidth(event.nativeEvent.layout.width)}
					>
						{pageWidth > 0 ? (
							<FlatList
								ref={pagesRef}
								testID="map-preview-pages"
								data={listings}
								keyExtractor={(offer) => offer.id}
								horizontal
								pagingEnabled
								showsHorizontalScrollIndicator={false}
								// iOS: a tap on the status bar scrolls the screen's list to the top, not this one
								scrollsToTop={false}
								getItemLayout={(_, itemIndex) => ({
									length: pageWidth,
									offset: pageWidth * itemIndex,
									index: itemIndex,
								})}
								// The header's "Angebot 2 von 3" once the swipe has settled
								onMomentumScrollEnd={(event) =>
									setIndex(
										Math.round(event.nativeEvent.contentOffset.x / pageWidth),
									)
								}
								extraData={shownIndex}
								renderItem={({ item, index: itemIndex }) => {
									// Screen readers only reach the shown card; they page with the arrows
									const isShown = itemIndex === shownIndex;
									return (
										<View
											style={{ width: pageWidth }}
											accessibilityElementsHidden={!isShown}
											importantForAccessibility={
												isShown ? "auto" : "no-hide-descendants"
											}
										>
											<ListingMapPreview listing={item} />
										</View>
									);
								}}
							/>
						) : (
							<ListingMapPreview listing={listing} />
						)}
					</View>
				) : (
					<ListingMapPreview listing={listing} className="flex-1" />
				)}
				{hasSeveral && (
					<Button
						variant="ghost"
						size="icon"
						accessibilityLabel={t("listings.map.next")}
						disabled={shownIndex === listings.length - 1}
						className="w-8"
						onPress={() => showOffer(shownIndex + 1)}
					>
						<SymbolView
							name={{ ios: "chevron.right", android: "chevron_right" }}
							size={16}
							tintColor={foreground}
						/>
					</Button>
				)}
			</View>
		</View>
	);
}

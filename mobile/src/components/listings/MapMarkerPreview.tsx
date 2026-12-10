import { formatListingCount } from "@food-swap/shared/listing-count";
import { formatPlace } from "@food-swap/shared/places";
import type { ListingResponse } from "@food-swap/shared/types";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { ListingMapPreview } from "@/components/listings/ListingMapPreview";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useThemeColor } from "@/hooks/useThemeColor";

type Props = {
	listings: ListingResponse[];
	onClose: () => void;
};

/**
 * The offers of one map marker, one at a time; several are paged with arrows. A new marker gets a
 * new key, so it starts at its first offer.
 */
export function MapMarkerPreview({ listings, onClose }: Props) {
	const { t } = useTranslation();
	const foreground = useThemeColor("--foreground");
	const [index, setIndex] = useState(0);
	// After reloading, the marker can have fewer offers; then its last one shows
	const shownIndex = Math.min(index, listings.length - 1);
	const listing = listings[shownIndex];
	const hasSeveral = listings.length > 1;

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
						onPress={() => setIndex(shownIndex - 1)}
					>
						<SymbolView
							name={{ ios: "chevron.left", android: "chevron_left" }}
							size={16}
							tintColor={foreground}
						/>
					</Button>
				)}
				<ListingMapPreview listing={listing} className="flex-1" />
				{hasSeveral && (
					<Button
						variant="ghost"
						size="icon"
						accessibilityLabel={t("listings.map.next")}
						disabled={shownIndex === listings.length - 1}
						className="w-8"
						onPress={() => setIndex(shownIndex + 1)}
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

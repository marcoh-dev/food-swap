import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

import { MapSourcesSheet } from "@/components/listings/MapSourcesSheet";
import { Text } from "@/components/ui/text";

/**
 * The map's credits, always readable on their own background; a tap lists the sources with their
 * pages. Instead of MapLibre's "i", which didn't respond to taps and got lost on light map areas.
 */
export function MapAttribution() {
	const { t } = useTranslation();
	return (
		<MapSourcesSheet>
			{(open) => (
				<Pressable
					onPress={open}
					accessibilityRole="button"
					accessibilityLabel={t("listings.map.attribution")}
					accessibilityHint={t("listings.map.attributionHint")}
					hitSlop={8}
					className="absolute top-2 left-2 rounded-sm bg-background/80 px-1.5 py-0.5 active:opacity-70"
				>
					{/* eslint-disable-next-line i18next/no-literal-string -- source names, the same in every language */}
					<Text className="text-[10px] text-foreground">
						OpenFreeMap © OpenMapTiles © OpenStreetMap
					</Text>
				</Pressable>
			)}
		</MapSourcesSheet>
	);
}

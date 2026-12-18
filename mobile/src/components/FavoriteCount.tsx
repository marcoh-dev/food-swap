import { Image } from "expo-image";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import { cn } from "@/lib/utils";

// Tinted with the theme colour below, so the colour in the file doesn't matter
const OUTLINE = require("@food-swap/shared/assets/favorite-outline.svg");

type Props = {
	/** How many users saved the listing */
	count: number;
	/** For the detail screen: larger, with the whole sentence instead of only the number */
	large?: boolean;
};

/**
 * How many users saved one of the user's own listings, as text next to the other details. Own
 * listings can't be saved, so there's no tomato button on their photo that looks tappable.
 */
export function FavoriteCount({ count, large = false }: Props) {
	const { t } = useTranslation();
	const mutedForeground = useThemeColor("--muted-foreground");
	const label = t("listings.favorite.count", { count });
	const iconSize = large ? 16 : 12;

	return (
		<View
			accessible
			accessibilityLabel={label}
			className={cn("flex-row items-center", large ? "gap-2" : "shrink-0 gap-1")}
		>
			<Image
				source={OUTLINE}
				style={{ width: iconSize, height: iconSize }}
				contentFit="contain"
				tintColor={mutedForeground}
			/>
			<Text
				className={cn(
					"text-muted-foreground",
					large ? "font-normal text-body-small" : "text-xs",
				)}
			>
				{large ? label : count}
			</Text>
		</View>
	);
}

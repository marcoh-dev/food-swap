import { Image } from "expo-image";
import { useTranslation } from "react-i18next";
import { Pressable, useColorScheme } from "react-native";

import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useToggleFavorite } from "@/hooks/useToggleFavorite";
import { cn } from "@/lib/utils";

// Tinted with the theme colours below, so the colours in the files don't matter
const FILLED = require("@food-swap/shared/assets/favorite-filled.svg");
const OUTLINE = require("@food-swap/shared/assets/favorite-outline.svg");

type Props = {
	listingId: string;
	/** The tomato's width and height; it fills about three quarters of it */
	size?: number;
	/** The circle's size, e.g. `size-7` */
	className?: string;
};

/**
 * Adds the listing to the Favoriten or removes it. Its circle looks like the "Endet bald" pill;
 * once saved, the tomato is filled: red in light mode, cream on a red circle in dark mode, where a
 * red tomato on the dark circle was hard to see.
 */
export function FavoriteButton({ listingId, size = 20, className }: Props) {
	const { t } = useTranslation();
	const favoriteIds = useFavoriteIds();
	const { mutate } = useToggleFavorite();
	const foreground = useThemeColor("--foreground");
	const primary = useThemeColor("--primary");
	const isFavorite = favoriteIds?.has(listingId) ?? false;
	const isDark = useColorScheme() === "dark";
	const isSavedInDarkMode = isFavorite && isDark;

	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={t("listings.favorite.label")}
			accessibilityState={{ selected: isFavorite }}
			// At least 44 pt to tap, also around the small circle on the card
			hitSlop={8}
			onPress={() => mutate({ listingId, isFavorite })}
			className={cn(
				"items-center justify-center rounded-full shadow-sm",
				isSavedInDarkMode ? "bg-primary" : "bg-background",
				className,
			)}
		>
			<Image
				source={isFavorite ? FILLED : OUTLINE}
				style={{ width: size, height: size }}
				contentFit="contain"
				tintColor={isFavorite && !isSavedInDarkMode ? primary : foreground}
			/>
		</Pressable>
	);
}

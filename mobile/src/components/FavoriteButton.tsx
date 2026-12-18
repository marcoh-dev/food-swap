import { Image } from "expo-image";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, Text, useColorScheme } from "react-native";

import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useToggleFavorite } from "@/hooks/useToggleFavorite";
import { cn } from "@/lib/utils";

// Tinted with the theme colours below, so the colours in the files don't matter
const FILLED = require("@food-swap/shared/assets/favorite-filled.svg");
const OUTLINE = require("@food-swap/shared/assets/favorite-outline.svg");

type Props = {
	listingId: string;
	/** How many users saved the listing */
	count: number;
	/** Off while logged out: then the button opens the login instead */
	canSave: boolean;
	/** For the detail screen's larger photo */
	large?: boolean;
};

/**
 * How many users saved the listing, and a button to add it to the Favoriten or remove it, or to log
 * in first. Own listings show the number as text instead (`FavoriteCount`). Once saved, the tomato
 * is filled: red in light mode, cream on a red background in dark mode, where a red tomato on the
 * dark one was hard to see.
 */
export function FavoriteButton({ listingId, count, canSave, large = false }: Props) {
	const { t } = useTranslation();
	const favoriteIds = useFavoriteIds();
	const { mutate } = useToggleFavorite();
	const foreground = useThemeColor("--foreground");
	const primary = useThemeColor("--primary");
	const isFavorite = canSave && (favoriteIds?.has(listingId) ?? false);
	const isDark = useColorScheme() === "dark";
	const isSavedInDarkMode = isFavorite && isDark;
	const iconSize = large ? 26 : 20;
	const countLabel = count > 0 ? t("listings.favorite.count", { count }) : undefined;

	const pillClassName = cn(
		"flex-row items-center justify-center rounded-full shadow-sm",
		large ? "h-9 gap-1.5" : "h-7 gap-1",
		// Without a number a fixed width, since Android ignored a minimum width here
		count > 0 ? (large ? "pr-2 pl-3" : "pr-1 pl-2") : large ? "w-12" : "w-10",
		isSavedInDarkMode ? "bg-primary" : "bg-background",
	);
	const content = (
		<>
			{count > 0 && (
				<Text className={cn("font-medium text-foreground", large ? "text-sm" : "text-xs")}>
					{count}
				</Text>
			)}
			<Image
				source={isFavorite ? FILLED : OUTLINE}
				style={{ width: iconSize, height: iconSize }}
				contentFit="contain"
				tintColor={isFavorite && !isSavedInDarkMode ? primary : foreground}
			/>
		</>
	);

	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={[
				t(canSave ? "listings.favorite.label" : "listings.favorite.loginLabel"),
				countLabel,
			]
				.filter(Boolean)
				.join(". ")}
			accessibilityState={{ selected: isFavorite }}
			// At least 44 pt to tap, also around the small pill on the card
			hitSlop={8}
			// The login modal closes with router.back(), so you're back here afterwards
			onPress={() => (canSave ? mutate({ listingId, isFavorite }) : router.push("/login"))}
			className={pillClassName}
		>
			{content}
		</Pressable>
	);
}

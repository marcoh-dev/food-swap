import { Image } from "expo-image";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useToggleFavorite } from "@/hooks/useToggleFavorite";
import { cn } from "@/lib/utils";

// The tomato of the Favoriten tab, tinted like a symbol
const TOMATO = require("@/assets/images/tabs/tomato.png");

type Props = {
	listingId: string;
	/** The tomato's width and height */
	size?: number;
	/** The button's look around the tomato, e.g. the pill on the card */
	className?: string;
};

/** Adds the listing to the Favoriten or removes it; the tomato turns red while it's saved. */
export function FavoriteButton({ listingId, size = 16, className }: Props) {
	const { t } = useTranslation();
	const favoriteIds = useFavoriteIds();
	const { mutate } = useToggleFavorite();
	const foreground = useThemeColor("--foreground");
	const primary = useThemeColor("--primary");
	const isFavorite = favoriteIds?.has(listingId) ?? false;

	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={t("listings.favorite.label")}
			accessibilityState={{ selected: isFavorite }}
			// At least 44 pt to tap, also around the small pill on the card
			hitSlop={8}
			onPress={() => mutate({ listingId, isFavorite })}
			className={cn("items-center justify-center active:opacity-70", className)}
		>
			<Image
				source={TOMATO}
				style={{ width: size, height: size }}
				contentFit="contain"
				tintColor={isFavorite ? primary : foreground}
			/>
		</Pressable>
	);
}

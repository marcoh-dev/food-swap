import { Image } from "expo-image";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Animated, StyleSheet, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import { cn } from "@/lib/utils";

// Tinted with the theme colours below, so the colour in the file doesn't matter
const OUTLINE = require("@food-swap/shared/assets/favorite-outline.svg");

const FLASH_IN = 200;
const FLASH_HOLD = 800;
const FLASH_OUT = 500;

type Props = {
	/** How many users saved the listing */
	count: number;
	/** For the detail screen: larger, with the whole sentence instead of only the number */
	large?: boolean;
};

/**
 * How many users saved one of the user's own listings, as text next to the other details. Own
 * listings can't be saved, so there's no tomato button on their photo that looks tappable. When
 * someone saves it while it's shown, tomato and number briefly turn red.
 */
export function FavoriteCount({ count, large = false }: Props) {
	const { t } = useTranslation();
	const mutedForeground = useThemeColor("--muted-foreground");
	const primary = useThemeColor("--primary");
	const label = t("listings.favorite.count", { count });
	const iconSize = large ? 16 : 12;

	// Only on a rise while shown: not when the card appears again while scrolling or the number drops
	const [flash] = useState(() => new Animated.Value(0));
	const previousCount = useRef(count);
	useEffect(() => {
		if (count > previousCount.current) {
			Animated.sequence([
				Animated.timing(flash, { toValue: 1, duration: FLASH_IN, useNativeDriver: true }),
				Animated.delay(FLASH_HOLD),
				Animated.timing(flash, { toValue: 0, duration: FLASH_OUT, useNativeDriver: true }),
			]).start();
		}
		previousCount.current = count;
	}, [count, flash]);

	const rowClassName = cn("flex-row items-center", large ? "gap-2" : "gap-1");
	// The red copy lies over the muted one and fades in, since the tint and text colour can't fade
	const content = (red: boolean) => (
		<>
			<Image
				source={OUTLINE}
				style={{ width: iconSize, height: iconSize }}
				contentFit="contain"
				tintColor={red ? primary : mutedForeground}
			/>
			<Text
				className={cn(
					red ? "text-primary" : "text-muted-foreground",
					large ? "font-normal text-body-small" : "text-xs",
				)}
			>
				{large ? label : count}
			</Text>
		</>
	);

	return (
		<View
			accessible
			accessibilityLabel={label}
			className={cn(rowClassName, !large && "shrink-0")}
		>
			{content(false)}
			<Animated.View
				style={[StyleSheet.absoluteFill, { opacity: flash }]}
				// Only a colour: the muted text below is the one to read
				accessibilityElementsHidden
				importantForAccessibility="no-hide-descendants"
			>
				<View className={rowClassName}>{content(true)}</View>
			</Animated.View>
		</View>
	);
}

import { ENDING_SOON_DAYS, getEndDateLabel, TIME_ZONE } from "@food-swap/shared/dates";
import { formatDistance, formatPlace } from "@food-swap/shared/places";
import type { ListingResponse } from "@food-swap/shared/types";
import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { ListingImagePlaceholder } from "@/components/ListingImagePlaceholder";
import { useThemeColor } from "@/hooks/useThemeColor";
import { LISTING_TYPE_ICONS } from "@/lib/listing";
import { cn } from "@/lib/utils";

type ListingCardProps = Pick<
	ListingResponse,
	"title" | "place" | "distance" | "type" | "category" | "tags" | "createdAt" | "endDate"
> & {
	/** The cover photo's URL. */
	image?: string;
	statusLabel?: string;
	/** Greys out the photo, for own offers that are deactivated or ended. */
	unavailable?: boolean;
	/** Calendar days until the end date (0 = today, negative = ended). */
	daysLeft: number;
	/** Opens the listing from a tap on the tags, which sit in their own scroll view. */
	onPress: () => void;
	/** The Favoriten button, at the bottom right of the photo. */
	favoriteButton?: ReactNode;
};

export default function ListingCard({
	title,
	image,
	place,
	distance,
	type,
	category,
	tags,
	createdAt,
	endDate,
	statusLabel,
	unavailable = false,
	daysLeft,
	onPress,
	favoriteButton,
}: ListingCardProps) {
	const { t } = useTranslation();
	const [tagsPressed, setTagsPressed] = useState(false);
	const endsSoon = daysLeft >= 0 && daysLeft <= ENDING_SOON_DAYS;

	const foreground = useThemeColor("--foreground");
	const mutedForeground = useThemeColor("--muted-foreground");
	const card = useThemeColor("--card");

	const firstRowCount = tags.length <= 2 ? tags.length : Math.ceil(tags.length / 2);
	const tagRows = [tags.slice(0, firstRowCount), tags.slice(firstRowCount)].filter(
		(row) => row.length > 0,
	);

	return (
		<View
			className={cn(
				// Without overflow-hidden the tags stop scrolling sideways (iOS and Android);
				// the shadow is drawn outside the card, so it isn't clipped
				"flex-row gap-3 overflow-hidden rounded-2xl bg-card p-2 shadow-card",
				tagsPressed && "opacity-70",
			)}
		>
			<View className="aspect-[10/11] w-2/5 self-start overflow-hidden rounded-lg bg-muted">
				{image ? (
					<Image
						source={{ uri: image }}
						style={StyleSheet.absoluteFill}
						contentFit="cover"
						transition={200}
					/>
				) : (
					<ListingImagePlaceholder />
				)}

				{unavailable && <View className="absolute inset-0 bg-overlay-muted" />}

				<View className="absolute inset-x-2 top-2 flex-row items-start justify-between gap-1">
					{/* Like on the detail screen; ended offers only show in "Meine Angebote" */}
					<View className="items-start gap-1">
						{daysLeft < 0 && (
							<View className="rounded-full border border-border bg-muted px-2 py-0.5">
								<Text className="font-medium text-xs text-muted-foreground">
									{t("listings.endDate.expired")}
								</Text>
							</View>
						)}
						{statusLabel && (
							<View className="rounded-full bg-primary px-2 py-0.5">
								<Text className="font-medium text-xs text-primary-foreground">
									{statusLabel}
								</Text>
							</View>
						)}
					</View>
					<View
						accessible
						accessibilityLabel={t(`listings.type.${type}`)}
						className="h-5 flex-row items-center justify-center rounded-full bg-background px-2 shadow-sm"
					>
						<SymbolView
							name={LISTING_TYPE_ICONS[type]}
							size={12}
							tintColor={foreground}
						/>
					</View>
				</View>

				{endsSoon && (
					<View className="absolute bottom-2 left-2 rounded-full bg-background px-2 py-0.5 shadow-sm">
						<Text className="font-medium text-xs text-foreground">
							{getEndDateLabel(daysLeft, endDate)}
						</Text>
					</View>
				)}

				{favoriteButton && (
					<View className="absolute right-2 bottom-2">{favoriteButton}</View>
				)}
			</View>

			<View className="min-w-0 flex-1 gap-1">
				<Text className="-mt-1 font-medium text-base text-foreground" numberOfLines={2}>
					{title}
				</Text>
				<View className="flex-row items-center gap-3">
					<View className="min-w-0 shrink flex-row items-center gap-1">
						<SymbolView
							name={{ ios: "mappin", android: "location_on" }}
							size={12}
							tintColor={mutedForeground}
						/>
						<Text className="shrink text-xs text-muted-foreground" numberOfLines={1}>
							{formatPlace(place)}
						</Text>
					</View>

					<View className="shrink-0 flex-row items-center gap-1">
						<SymbolView
							name={{ ios: "calendar", android: "calendar_today" }}
							size={12}
							tintColor={mutedForeground}
						/>
						<Text className="text-xs text-muted-foreground">
							{new Date(createdAt).toLocaleDateString("de-DE", {
								day: "2-digit",
								month: "2-digit",
								timeZone: TIME_ZONE,
							})}
						</Text>
					</View>
				</View>

				{/* Only after a search with a place; 0 in the searched place itself */}
				{distance !== undefined && (
					<View className="flex-row items-center gap-1">
						<SymbolView
							name={{ ios: "location", android: "near_me" }}
							size={12}
							tintColor={mutedForeground}
						/>
						<Text className="text-xs text-muted-foreground">
							{formatDistance(distance)}
						</Text>
					</View>
				)}
				<View className="mt-1 items-start gap-2">
					<View className="rounded-full bg-category px-2 py-0.5">
						<Text
							className="font-medium text-xs text-category-foreground"
							numberOfLines={1}
						>
							{category.name}
						</Text>
					</View>

					{tags.length > 0 && (
						// Reaches into the space to the image and to the card's end, so tags that don't fit
						// continue there and fade out instead of being cut off at the text
						<View className="-mr-2 -ml-3 self-stretch">
							<ScrollView
								horizontal
								showsHorizontalScrollIndicator={false}
								// Off, so a tap on the iOS status bar scrolls the list, see Carousel
								scrollsToTop={false}
							>
								{/* Touches on the tags go to this Pressable instead of the card's, which would keep
								them and block scrolling. Inside the scroll view, a swipe cancels it and scrolls. */}
								<Pressable
									accessible={false}
									onPress={onPress}
									onPressIn={() => setTagsPressed(true)}
									onPressOut={() => setTagsPressed(false)}
									className="gap-1 pr-2 pl-3"
								>
									{tagRows.map((row, i) => (
										<View key={i} className="flex-row gap-1">
											{row.map((tag) => (
												<View
													key={tag.id}
													className="rounded-full border border-input px-2 py-0.5"
												>
													<Text className="font-medium text-xs text-foreground">
														{tag.name}
													</Text>
												</View>
											))}
										</View>
									))}
								</Pressable>
							</ScrollView>
							{/* In the card's colour, so they're invisible over the empty space when nothing is cut off */}
							{card && (
								<>
									<View
										className="pointer-events-none absolute inset-y-0 left-0 w-3"
										style={{
											backgroundImage: `linear-gradient(to right, ${card} 35%, ${card}00)`,
										}}
									/>
									<View
										className="pointer-events-none absolute inset-y-0 right-0 w-4"
										style={{
											backgroundImage: `linear-gradient(to left, ${card} 35%, ${card}00)`,
										}}
									/>
								</>
							)}
						</View>
					)}
				</View>
			</View>
		</View>
	);
}

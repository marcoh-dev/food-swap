import { TIME_ZONE } from "@food-swap/shared/dates";
import { formatDistance, formatPlace } from "@food-swap/shared/places";
import type { ListingResponse } from "@food-swap/shared/types";
import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { type ReactNode, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { FavoriteCount } from "@/components/FavoriteCount";
import { ListingImagePlaceholder } from "@/components/ListingImagePlaceholder";
import { EndDatePill, StatusPill, TypePill } from "@/components/PhotoPills";
import { useThemeColor } from "@/hooks/useThemeColor";
import { MapPinIcon, NavigationIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";

type ListingCardProps = Pick<
	ListingResponse,
	"title" | "place" | "distance" | "type" | "category" | "tags" | "createdAt" | "endDate"
> & {
	/** The cover photo's URL. */
	image?: string;
	statusLabel?: string;
	/** Darkens the photo, for offers that are reserved, deactivated or ended. */
	dimPhoto?: boolean;
	/** Calendar days until the end date (0 = today, negative = ended). */
	daysLeft: number;
	/** "Wird am … gelöscht", for the owner of an ended offer. */
	deletionLabel?: string | null;
	/** Opens the listing from a tap on the tags, which sit in their own scroll view. */
	onPress: () => void;
	/** The Favoriten button with the number of saves, at the bottom right of the photo. */
	favoriteButton?: ReactNode;
	/** On own listings: how many users saved it, next to the place and date instead of a button. */
	favoriteCount?: number;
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
	dimPhoto = false,
	daysLeft,
	deletionLabel,
	onPress,
	favoriteButton,
	favoriteCount,
}: ListingCardProps) {
	const [tagsPressed, setTagsPressed] = useState(false);

	const mutedForeground = useThemeColor("--muted-foreground");
	const destructive = useThemeColor("--destructive");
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

				{dimPhoto && <View className="absolute inset-0 bg-overlay-muted" />}

				<View className="absolute top-2 left-2">
					<EndDatePill daysLeft={daysLeft} endDate={endDate} />
				</View>

				{statusLabel && (
					<View className="absolute inset-0 items-center justify-center">
						<StatusPill label={statusLabel} />
					</View>
				)}

				<View className="absolute bottom-2 left-2">
					<TypePill type={type} />
				</View>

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
						<MapPinIcon size={12} color={mutedForeground} />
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

					{!!favoriteCount && <FavoriteCount count={favoriteCount} />}
				</View>

				{/* Only after a search with a place; 0 in the searched place itself */}
				{distance !== undefined && (
					<View className="flex-row items-center gap-1">
						<NavigationIcon size={12} color={mutedForeground} />
						<Text className="text-xs text-muted-foreground">
							{formatDistance(distance)}
						</Text>
					</View>
				)}

				{deletionLabel && (
					<View className="flex-row items-center gap-1">
						<SymbolView
							name={{ ios: "exclamationmark.circle", android: "error" }}
							size={12}
							tintColor={destructive}
						/>
						<Text className="shrink text-xs text-muted-foreground">
							{deletionLabel}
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

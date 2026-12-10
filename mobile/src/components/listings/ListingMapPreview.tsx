import { ENDING_SOON_DAYS, getDaysUntil, getEndDateLabel } from "@food-swap/shared/dates";
import type { ListingResponse } from "@food-swap/shared/types";
import { Image } from "expo-image";
import { Link } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { ListingImagePlaceholder } from "@/components/ListingImagePlaceholder";
import { Text } from "@/components/ui/text";
import { useThemeColor } from "@/hooks/useThemeColor";
import { LISTING_TYPE_ICONS, listingImageUrl } from "@/lib/listing";
import { cn } from "@/lib/utils";

type Props = {
	listing: ListingResponse;
	className?: string;
};

/**
 * A small card for an offer on the map: photo with the type, title, the end and the category;
 * opens the offer.
 */
export function ListingMapPreview({ listing, className }: Props) {
	const { t } = useTranslation();
	const image = listing.images[0] && listingImageUrl(listing.images[0]);
	const foreground = useThemeColor("--foreground");
	const daysLeft = getDaysUntil(listing.endDate);
	// Like on the listing card: only within the last week, e.g. "Noch 5 Tage"
	const endsSoon = daysLeft >= 0 && daysLeft <= ENDING_SOON_DAYS;

	return (
		<Link href={`/listings/${listing.id}`} asChild>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={listing.title}
				accessibilityHint={t("listings.openHint")}
				className={cn("flex-row gap-3 rounded-xl bg-card p-2 active:opacity-70", className)}
			>
				{/* Rounded on all corners, like the image on the listing card */}
				<View className="size-20 overflow-hidden rounded-lg bg-muted">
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
					<View
						accessible
						accessibilityLabel={t(`listings.type.${listing.type}`)}
						className="absolute top-1 right-1 size-5 items-center justify-center rounded-full bg-background shadow-sm"
					>
						<SymbolView
							name={LISTING_TYPE_ICONS[listing.type]}
							size={12}
							tintColor={foreground}
						/>
					</View>
				</View>
				<View className="min-w-0 flex-1 gap-0.5">
					<Text
						className="-mt-0.5 font-medium text-sm"
						numberOfLines={2}
						// Android splits long words at syllables with a hyphen instead of anywhere
						android_hyphenationFrequency="normal"
					>
						{listing.title}
					</Text>
					{endsSoon && (
						<Text className="text-xs text-muted-foreground" numberOfLines={1}>
							{getEndDateLabel(daysLeft, listing.endDate)}
						</Text>
					)}
					{/* Like on the listing card */}
					<View className="mt-1 max-w-full self-start rounded-full bg-category px-2 py-0.5">
						<Text
							className="font-medium text-xs text-category-foreground"
							numberOfLines={1}
						>
							{listing.category.name}
						</Text>
					</View>
				</View>
			</Pressable>
		</Link>
	);
}

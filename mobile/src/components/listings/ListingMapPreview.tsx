import { formatPlace } from "@food-swap/shared/places";
import type { ListingResponse } from "@food-swap/shared/types";
import { Image } from "expo-image";
import { Link } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { ListingImagePlaceholder } from "@/components/ListingImagePlaceholder";
import { Text } from "@/components/ui/text";
import { listingImageUrl } from "@/lib/listing";
import { cn } from "@/lib/utils";

type Props = {
	listing: ListingResponse;
	className?: string;
};

/** A small card for an offer on the map: photo, title and place; opens the offer. */
export function ListingMapPreview({ listing, className }: Props) {
	const image = listing.images[0] && listingImageUrl(listing.images[0]);

	return (
		<Link href={`/listings/${listing.id}`} asChild>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={listing.title}
				accessibilityHint="Öffnet das Angebot"
				className={cn(
					"h-16 flex-row overflow-hidden rounded-lg bg-card active:opacity-70",
					className,
				)}
			>
				<View className="w-16 bg-muted">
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
				</View>
				<View className="min-w-0 flex-1 justify-center px-3">
					<Text className="font-medium text-sm" numberOfLines={2}>
						{listing.title}
					</Text>
					<Text className="text-xs text-muted-foreground" numberOfLines={1}>
						{formatPlace(listing.place)}
					</Text>
				</View>
			</Pressable>
		</Link>
	);
}

import type { ListingImage } from "@food-swap/shared/types";
import { Image } from "expo-image";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

import { ListingImagePlaceholder } from "@/components/ListingImagePlaceholder";
import { listingImageUrl } from "@/lib/listing";
import { cn } from "@/lib/utils";

type Props = {
	images: ListingImage[];
	/** The listing's title, read out by screen readers with each photo. */
	title: string;
};

/** A listing's photos to swipe through, with dots when there's more than one; fills its parent. */
export function ListingPhotos({ images, title }: Props) {
	const { t } = useTranslation();
	const [size, setSize] = useState({ width: 0, height: 0 });
	const [index, setIndex] = useState(0);

	if (images.length === 0) {
		return <ListingImagePlaceholder />;
	}

	return (
		<View
			style={StyleSheet.absoluteFill}
			onLayout={(event) => setSize(event.nativeEvent.layout)}
		>
			<ScrollView
				horizontal
				pagingEnabled
				// A single photo has nothing to swipe to; otherwise iOS lets it bounce sideways
				scrollEnabled={images.length > 1}
				showsHorizontalScrollIndicator={false}
				// Off, so a tap on the iOS status bar scrolls the page, see Carousel
				scrollsToTop={false}
				scrollEventThrottle={16}
				onScroll={(event) => {
					if (!size.width) return;
					setIndex(Math.round(event.nativeEvent.contentOffset.x / size.width));
				}}
			>
				{images.map((image, i) => (
					<Image
						key={image.id}
						source={{ uri: listingImageUrl(image) }}
						style={size}
						contentFit="cover"
						transition={200}
						accessible
						accessibilityLabel={
							images.length > 1
								? t("listings.photos.photoOf", {
										index: i + 1,
										count: images.length,
										title,
									})
								: title
						}
					/>
				))}
			</ScrollView>

			{images.length > 1 && (
				<View
					testID="listing-photo-dots"
					className="pointer-events-none absolute inset-x-0 bottom-3 items-center"
				>
					{/* Dark behind light dots, so they show on light and dark photos alike */}
					<View className="flex-row gap-1.5 rounded-full bg-black/40 px-2 py-1.5">
						{images.map((image, i) => (
							<View
								key={image.id}
								className={cn(
									"h-1.5 w-1.5 rounded-full",
									i === index
										? "bg-overlay-foreground"
										: "bg-overlay-foreground/50",
								)}
							/>
						))}
					</View>
				</View>
			)}
		</View>
	);
}

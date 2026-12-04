import {
	ENDING_SOON_DAYS,
	getDaysUntil,
	getEndDateLabel,
	TIME_ZONE,
} from "@food-swap/shared/dates";
import { formatPlace } from "@food-swap/shared/places";
import type { ListingResponse } from "@food-swap/shared/types";
import { SymbolView } from "expo-symbols";
import { Image, ScrollView, Text, View } from "react-native";

import { ListingImagePlaceholder } from "@/components/ListingImagePlaceholder";
import { useThemeColor } from "@/hooks/useThemeColor";
import { LISTING_TYPE_ICONS, LISTING_TYPE_LABELS } from "@/lib/listing";

type ListingCardProps = Pick<
	ListingResponse,
	"title" | "image" | "place" | "type" | "category" | "tags" | "createdAt" | "endDate"
> & {
	statusLabel?: string;
	now: number;
};

export default function ListingCard({
	title,
	image,
	place,
	type,
	category,
	tags,
	createdAt,
	endDate,
	statusLabel,
	now,
}: ListingCardProps) {
	const daysLeft = getDaysUntil(endDate, new Date(now));
	const endsSoon = daysLeft >= 0 && daysLeft <= ENDING_SOON_DAYS;

	const foreground = useThemeColor("--foreground");
	const mutedForeground = useThemeColor("--muted-foreground");

	const firstRowCount = tags.length <= 2 ? tags.length : Math.ceil(tags.length / 2);
	const tagRows = [tags.slice(0, firstRowCount), tags.slice(firstRowCount)].filter(
		(row) => row.length > 0,
	);

	return (
		<View className="flex-row gap-3 rounded-2xl bg-card p-2 shadow-card">
			<View className="aspect-[10/11] w-2/5 self-start overflow-hidden rounded-lg bg-muted">
				{image ? (
					<Image
						source={{ uri: image }}
						className="absolute inset-0"
						resizeMode="cover"
					/>
				) : (
					<ListingImagePlaceholder />
				)}

				<View className="absolute inset-x-2 top-2 flex-row items-start justify-between gap-1">
					{statusLabel ? (
						<View className="rounded-full bg-primary px-2 py-0.5">
							<Text className="font-medium text-xs text-primary-foreground">
								{statusLabel}
							</Text>
						</View>
					) : (
						<View />
					)}
					<View
						accessible
						accessibilityLabel={LISTING_TYPE_LABELS[type]}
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
						<ScrollView
							horizontal
							showsHorizontalScrollIndicator={false}
							contentContainerClassName="flex-col gap-1"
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
						</ScrollView>
					)}
				</View>
			</View>
		</View>
	);
}

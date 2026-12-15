import {
	ENDING_SOON_DAYS,
	formatDate,
	getDaysUntil,
	getDeletionLabel,
	getEndDateLabel,
} from "@food-swap/shared/dates";
import { badgeStatuses } from "@food-swap/shared/listing-status";
import { formatPlace } from "@food-swap/shared/places";
import type { PaginatedListingsResponse } from "@food-swap/shared/types";
import { type InfiniteData, useQueryClient } from "@tanstack/react-query";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Platform, Pressable, RefreshControl, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { z } from "zod";

import { listingChatQueryKey } from "@/api/chats";
import { FAVORITE_IDS_QUERY_KEY } from "@/api/favorites";
import { LISTINGS_LIST_QUERY_KEY } from "@/api/listings";
import { isNotFoundError } from "@/api/request";
import { useAuth } from "@/components/AuthProvider";
import { FavoriteButton } from "@/components/FavoriteButton";
import { ListingChatCard } from "@/components/ListingChatCard";
import { ListingPhotos } from "@/components/ListingPhotos";
import { ListingOwnerActions } from "@/components/listings/ListingOwnerActions";
import { OfflineBanner } from "@/components/OfflineBanner";
import { ServerErrorNotice } from "@/components/ServerErrorNotice";
import { StateScreen } from "@/components/StateScreen";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useListing } from "@/hooks/useListing";
import { useThemeColor } from "@/hooks/useThemeColor";
import { LISTING_TYPE_ICONS } from "@/lib/listing";
import { HOME_ROUTE } from "@/lib/routes";
import { cn } from "@/lib/utils";

export default function ListingDetail() {
	const { t } = useTranslation();
	const { id } = useLocalSearchParams<{ id: string }>();
	// Invalid IDs would get a 400 from the backend, which is retried like a server error.
	const isValidId = z.uuid().safeParse(id).success;
	const {
		data: listing,
		dataUpdatedAt,
		error,
		isError,
		isFetching,
		isPlaceholderData,
		refetch,
	} = useListing(id, { enabled: isValidId });
	const isOnline = useIsOnline();
	const queryClient = useQueryClient();
	const router = useRouter();
	const { isLoggedIn } = useAuth();
	const { data: currentUser } = useCurrentUser({ enabled: isLoggedIn });
	const foreground = useThemeColor("--foreground");
	const mutedForeground = useThemeColor("--muted-foreground");
	const destructive = useThemeColor("--destructive");
	const card = useThemeColor("--card");
	const background = useThemeColor("--background");
	const insets = useSafeAreaInsets();
	const [isRefreshing, setIsRefreshing] = useState(false);

	async function refresh() {
		if (!isOnline) {
			return;
		}

		setIsRefreshing(true);
		// Also whether the user has a chat about it and whether it's saved (e.g. changed on the web)
		await Promise.all([
			refetch(),
			queryClient.invalidateQueries({ queryKey: listingChatQueryKey(id) }),
			queryClient.invalidateQueries({ queryKey: FAVORITE_IDS_QUERY_KEY }),
		]);
		setIsRefreshing(false);
	}

	const isNotFound = !isValidId || isNotFoundError(error);

	useEffect(() => {
		// The listing was deleted: reload the offers lists so it's gone there too. Only the
		// lists, not this listing, otherwise this query would be refetched and fail again.
		if (isNotFoundError(error)) {
			void queryClient.invalidateQueries({ queryKey: LISTINGS_LIST_QUERY_KEY });
		}
	}, [error, queryClient]);

	if (isNotFound) {
		return <ListingNotFound />;
	}

	const errorNotice = isOnline && isError && (
		<ServerErrorNotice
			message={listing ? t("listings.detail.refreshError") : t("listings.detail.loadError")}
		>
			<Button
				variant="outline"
				className="self-start"
				disabled={isFetching}
				onPress={() => void refetch()}
			>
				<Text>{t("common.retry")}</Text>
			</Button>
		</ServerErrorNotice>
	);

	if (!listing) {
		return (
			<View className="flex-1 bg-background">
				<StateScreen>
					{errorNotice}
					{isOnline && !isError && (
						<View className="flex-1 items-center justify-center">
							<ActivityIndicator size="large" color={mutedForeground} />
						</View>
					)}
				</StateScreen>
				<OfflineBanner header="native" />
			</View>
		);
	}

	// Shown from the offers list while the listing itself hasn't loaded: as old as that list
	const loadedAt = isPlaceholderData
		? queryClient
				.getQueryCache()
				.findAll({ queryKey: LISTINGS_LIST_QUERY_KEY })
				.find((query) =>
					// The map's query has no pages: it lives under the same key to be refreshed with the lists
					(
						query.state.data as InfiniteData<PaginatedListingsResponse> | undefined
					)?.pages?.some((page) => page.data.some((item) => item.id === id)),
				)?.state.dataUpdatedAt
		: dataUpdatedAt;
	const daysLeft = getDaysUntil(listing.endDate);
	const isExpired = daysLeft < 0;
	const isUnavailable = isExpired || listing.status === "deactivated";
	const endsSoon = daysLeft >= 0 && daysLeft <= ENDING_SOON_DAYS;
	const isOwner = isLoggedIn && currentUser?.id === listing.owner.id;
	const deletionLabel = isOwner ? getDeletionLabel(listing.endDate) : null;
	const statusLabel = badgeStatuses.includes(listing.status)
		? t(`listings.status.${listing.status}`)
		: undefined;
	const ownerName = listing.owner.name ?? listing.owner.username;
	const { place } = listing;

	// The scroll view must be the screen's first child, like on the tabs (iOS insets). It scrolls a
	// focused text field (the message card) above the keyboard; a component from another library,
	// so it takes styles instead of className.
	return (
		<View className="flex-1 bg-background">
			<KeyboardAwareScrollView
				style={{ backgroundColor: background }}
				// iOS adds the bottom inset itself (contentInsetAdjustmentBehavior), Android draws behind the navigation bar.
				contentContainerStyle={{
					paddingBottom: Platform.OS === "android" ? insets.bottom + 24 : 24,
				}}
				contentInsetAdjustmentBehavior="automatic"
				// Taps on buttons (e.g. sending a message) work while the keyboard is open
				keyboardShouldPersistTaps="handled"
				bottomOffset={16}
				// The keyboard covers the bottom inset, which the padding above already keeps room for
				extraKeyboardSpace={-insets.bottom}
				refreshControl={
					<RefreshControl
						refreshing={isRefreshing}
						onRefresh={refresh}
						tintColor={mutedForeground}
						colors={mutedForeground ? [mutedForeground] : undefined}
						progressBackgroundColor={card}
					/>
				}
			>
				{errorNotice && <View className="px-6 py-4">{errorNotice}</View>}

				<View className="aspect-square w-full bg-muted">
					<ListingPhotos images={listing.images} title={listing.title} />

					{isUnavailable && (
						<View className="pointer-events-none absolute inset-0 items-center justify-center bg-overlay-muted p-4">
							<Text className="text-center font-semibold text-overlay-foreground">
								{t("listings.unavailable")}
							</Text>
						</View>
					)}

					<View className="pointer-events-none absolute inset-x-3 top-3 flex-row items-start justify-between gap-2">
						<View className="items-start gap-1">
							{isExpired && (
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
						<View className="flex-row items-center gap-1 rounded-full bg-background px-2 py-0.5 shadow-sm">
							<SymbolView
								name={LISTING_TYPE_ICONS[listing.type]}
								size={12}
								tintColor={foreground}
							/>
							<Text className="font-medium text-xs text-foreground">
								{t(`listings.type.${listing.type}`)}
							</Text>
						</View>
					</View>

					{endsSoon && (
						<View className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-background px-2 py-0.5 shadow-sm">
							<Text className="font-medium text-xs text-foreground">
								{getEndDateLabel(daysLeft, listing.endDate)}
							</Text>
						</View>
					)}

					{/* Like on the card; own listings can't be saved */}
					{isLoggedIn && currentUser && !isOwner && (
						<View className="absolute right-3 bottom-3">
							<FavoriteButton listingId={listing.id} size={26} className="size-9" />
						</View>
					)}
				</View>

				<View className="gap-4 px-6 pt-5">
					<Text variant="h2">{listing.title}</Text>
					<View className="gap-2">
						<MetaRow
							icon={{ ios: "mappin", android: "location_on" }}
							color={mutedForeground}
						>
							{formatPlace(place)}
						</MetaRow>
						{isOwner ? (
							<Link href="/me" asChild>
								<Pressable
									accessibilityRole="link"
									accessibilityLabel={`${t("listings.detail.offeredBy")} ${ownerName}`}
								>
									{({ pressed }) => (
										<View className={cn(pressed && "opacity-70")}>
											<MetaRow
												icon={{ ios: "person", android: "person" }}
												color={mutedForeground}
											>
												{ownerName}
											</MetaRow>
										</View>
									)}
								</Pressable>
							</Link>
						) : (
							<MetaRow
								icon={{ ios: "person", android: "person" }}
								color={mutedForeground}
								accessibilityLabel={`${t("listings.detail.offeredBy")} ${ownerName}`}
							>
								{ownerName}
							</MetaRow>
						)}
						<MetaRow
							icon={{ ios: "calendar", android: "calendar_today" }}
							color={mutedForeground}
						>
							{t("listings.detail.createdOn", {
								date: formatDate(listing.createdAt),
							})}
						</MetaRow>
						{isOwner && (
							<MetaRow
								icon={{ ios: "timer", android: "timer" }}
								color={mutedForeground}
							>
								{t("listings.endDate.until", { date: formatDate(listing.endDate) })}
							</MetaRow>
						)}
						{deletionLabel && (
							<MetaRow
								icon={{ ios: "exclamationmark.circle", android: "error" }}
								color={destructive}
							>
								{deletionLabel}
							</MetaRow>
						)}
					</View>

					<View className="flex-row flex-wrap gap-1">
						<View className="rounded-full bg-category px-2 py-0.5">
							<Text className="font-medium text-xs text-category-foreground">
								{listing.category.name}
							</Text>
						</View>
						{listing.tags.map((tag) => (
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

					<Text>{listing.description}</Text>

					{isOwner && (
						<ListingOwnerActions
							listing={listing}
							// Opened by a link, there may be no screen below to go back to
							onDeleted={() =>
								router.canGoBack() ? router.back() : router.dismissTo(HOME_ROUTE)
							}
						/>
					)}

					{isLoggedIn && currentUser && !isOwner && (
						<ListingChatCard listingId={listing.id} ownerName={ownerName} />
					)}

					{!isLoggedIn && (
						<View className="gap-3 rounded-lg bg-muted p-4">
							<Text>{t("listings.detail.loginToWrite", { name: ownerName })}</Text>
							{/* The login modal closes with router.back(), so you're back here afterwards */}
							<Button
								variant="outline"
								className="self-start"
								onPress={() => router.push("/login")}
							>
								<Text>{t("auth.login.submit")}</Text>
							</Button>
						</View>
					)}
				</View>
			</KeyboardAwareScrollView>
			<OfflineBanner header="native" loadedAt={loadedAt} />
		</View>
	);
}

function MetaRow({
	icon,
	color,
	children,
	accessibilityLabel,
}: {
	icon: SymbolViewProps["name"];
	color: string | undefined;
	children: string;
	accessibilityLabel?: string;
}) {
	return (
		<View
			className="flex-row items-center gap-2"
			accessible
			accessibilityLabel={accessibilityLabel ?? children}
		>
			<SymbolView name={icon} size={16} tintColor={color} />
			<Text variant="muted" className="flex-1">
				{children}
			</Text>
		</View>
	);
}

function ListingNotFound() {
	const { t } = useTranslation();
	const router = useRouter();

	return (
		<StateScreen>
			<Text variant="h2">{t("listings.notFound.title")}</Text>
			<Text variant="muted">{t("listings.notFound.text")}</Text>
			<Button className="self-start" onPress={() => router.dismissTo(HOME_ROUTE)}>
				<Text>{t("listings.notFound.back")}</Text>
			</Button>
		</StateScreen>
	);
}

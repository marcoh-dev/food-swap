import { formatDate, getDaysUntil, getDeletionLabel } from "@food-swap/shared/dates";
import { formatPlace } from "@food-swap/shared/places";
import type { PaginatedListingsResponse } from "@food-swap/shared/types";
import { type InfiniteData, useQueryClient } from "@tanstack/react-query";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { type ReactNode, useEffect, useState } from "react";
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
import { FavoriteCount } from "@/components/FavoriteCount";
import { ListingChatCard } from "@/components/ListingChatCard";
import { ListingPhotos } from "@/components/ListingPhotos";
import { ListingOwnerActions } from "@/components/listings/ListingOwnerActions";
import { OfflineBanner } from "@/components/OfflineBanner";
import { EndDatePill, TypePill } from "@/components/PhotoPills";
import { ServerErrorNotice } from "@/components/ServerErrorNotice";
import { StateScreen } from "@/components/StateScreen";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useListing } from "@/hooks/useListing";
import { useThemeColor } from "@/hooks/useThemeColor";
import { MapPinIcon, TimerIcon } from "@/lib/icons";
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
	// On the darkened photo, instead of the card's "Deaktiviert" or "Reserviert"
	let photoNotice: string | undefined;
	if (daysLeft < 0 || listing.status === "deactivated") photoNotice = t("listings.unavailable");
	else if (listing.status === "reserved") photoNotice = t("listings.reserved");
	const isOwner = isLoggedIn && currentUser?.id === listing.owner.id;
	const deletionLabel = isOwner ? getDeletionLabel(listing.endDate) : null;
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

					{photoNotice && (
						<View className="pointer-events-none absolute inset-0 items-center justify-center bg-overlay-muted p-4">
							<Text
								className="text-center font-semibold text-overlay-foreground"
								// Like on the web, so it's readable on light photos too
								style={{
									textShadowColor: "#000000",
									textShadowOffset: { width: 0, height: 1 },
									textShadowRadius: 6,
								}}
							>
								{photoNotice}
							</Text>
						</View>
					)}

					<View className="pointer-events-none absolute top-3 left-3">
						<EndDatePill daysLeft={daysLeft} endDate={listing.endDate} />
					</View>

					<View className="pointer-events-none absolute bottom-3 left-3">
						<TypePill type={listing.type} size="large" />
					</View>

					{/* Like on the card; own listings can't be saved, they show the number below instead */}
					{!isOwner && (
						<View className="absolute right-3 bottom-3">
							<FavoriteButton
								listingId={listing.id}
								count={listing.favoriteCount}
								isLoggedIn={isLoggedIn && !!currentUser}
								large
							/>
						</View>
					)}
				</View>

				<View className="gap-4 px-6 pt-5">
					<Text variant="h2">{listing.title}</Text>
					<View className="gap-2">
						<MetaRow icon={<MapPinIcon size={16} color={mutedForeground} />}>
							{formatPlace(place)}
						</MetaRow>
						<Link href={isOwner ? "/me" : `/users/${listing.owner.id}`} asChild>
							<Pressable
								accessibilityRole="link"
								accessibilityLabel={`${t("listings.detail.offeredBy")} ${ownerName}`}
							>
								{({ pressed }) => (
									<View className={cn(pressed && "opacity-70")}>
										<MetaRow
											icon={
												<SymbolView
													name={{ ios: "person", android: "person" }}
													size={16}
													tintColor={mutedForeground}
												/>
											}
										>
											{ownerName}
										</MetaRow>
									</View>
								)}
							</Pressable>
						</Link>
						<MetaRow
							icon={
								<SymbolView
									name={{ ios: "calendar", android: "calendar_today" }}
									size={16}
									tintColor={mutedForeground}
								/>
							}
						>
							{t("listings.detail.createdOn", {
								date: formatDate(listing.createdAt),
							})}
						</MetaRow>
						{isOwner && (
							<MetaRow icon={<TimerIcon size={16} color={mutedForeground} />}>
								{t("listings.endDate.until", { date: formatDate(listing.endDate) })}
							</MetaRow>
						)}
						{isOwner && listing.favoriteCount > 0 && (
							<FavoriteCount count={listing.favoriteCount} large />
						)}
						{deletionLabel && (
							<MetaRow
								icon={
									<SymbolView
										name={{ ios: "exclamationmark.circle", android: "error" }}
										size={16}
										tintColor={destructive}
									/>
								}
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
	children,
	accessibilityLabel,
}: {
	icon: ReactNode;
	children: string;
	accessibilityLabel?: string;
}) {
	return (
		<View
			className="flex-row items-center gap-2"
			accessible
			accessibilityLabel={accessibilityLabel ?? children}
		>
			{icon}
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

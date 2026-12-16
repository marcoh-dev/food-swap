import { getDaysUntil } from "@food-swap/shared/dates";
import { formatListingCount } from "@food-swap/shared/listing-count";
import { badgeStatuses } from "@food-swap/shared/listing-status";
import { FAVORITES_SORT_LABELS } from "@food-swap/shared/sorting";
import type { ListingResponse, SortOption } from "@food-swap/shared/types";
import { useQueryClient } from "@tanstack/react-query";
import { Link, router, useNavigation } from "expo-router";
import type {
	NavigationProp,
	ParamListBase,
	TabNavigationState,
} from "expo-router/react-navigation";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	ActivityIndicator,
	FlatList,
	Platform,
	Pressable,
	RefreshControl,
	View,
} from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FAVORITE_IDS_QUERY_KEY } from "@/api/favorites";
import { useAuth } from "@/components/AuthProvider";
import { FavoriteButton } from "@/components/FavoriteButton";
import ListingCard from "@/components/ListingCard";
import { ListingOwnerActions } from "@/components/listings/ListingOwnerActions";
import { ListScrollLockContext } from "@/components/listings/ListScrollLock";
import { OfflineBanner } from "@/components/OfflineBanner";
import { ServerErrorNotice } from "@/components/ServerErrorNotice";
import { SortingMenu } from "@/components/SortingMenu";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useListings } from "@/hooks/useListings";
import { useThemeColor } from "@/hooks/useThemeColor";
import { formatLoadedAt } from "@/lib/date";
import { listingImageUrl } from "@/lib/listing";
import { tabSnapshotScrollProps } from "@/lib/tabSnapshot";
import { cn } from "@/lib/utils";

type Props = {
	/** Filters the listings; the sort is chosen in the list itself */
	term?: string;
	/** The place's slug; also filters the listings */
	place?: string;
	/** The category's slug; also filters the listings */
	category?: string;
	/** Above the listings: the screen's own content (heading, carousel, search) */
	header: ReactNode;
	/** On a stack screen with a native header, instead of a tab with only the status bar above */
	hasNativeHeader?: boolean;
	/** Shown when there are no listings */
	emptyText: string;
	/** The count's text next to the sorting menu; "132 Angebote" by default */
	formatCount?: (total: number) => string;
	/** The count on its own line above the sorting menu, for a long text (e.g. the search) */
	countAboveSort?: boolean;
	/** Shows only this user's listings (on the profile), instead of the offers */
	userId?: string;
	/** Shows the user's Favoriten instead of the offers, newest saved first */
	favorites?: boolean;
	/** Also called on pull to refresh, e.g. to reload the profile above the list */
	onRefresh?: () => Promise<unknown>;
	/** Shows "Bearbeiten", the status menu and deleting under each listing (the owner's own list) */
	showOwnerActions?: boolean;
	/** The list's heading, e.g. "Meine Angebote"; the sorting menu then sits on its right as a symbol */
	title?: string;
};

// Room for the spinner, the offline text or the error text with its button
const FOOTER_HEIGHT = 112;
const FOOTER_SHRINK_MS = 300;
// The gap between the list's rows (gap-3)
const LIST_GAP = 12;
// Scrolled less than this counts as being at the top
const AT_TOP_THRESHOLD = 40;

// The tab navigator's events that the list listens to
type TabNavigation = NavigationProp<
	ParamListBase,
	string,
	undefined,
	TabNavigationState<ParamListBase>,
	object,
	{ tabPress: { data: undefined; canPreventDefault: true } }
>;

export function ListingsList({
	term,
	place,
	category,
	header,
	hasNativeHeader,
	emptyText,
	formatCount = formatListingCount,
	countAboveSort,
	userId,
	favorites,
	onRefresh,
	showOwnerActions,
	title,
}: Props) {
	const { t } = useTranslation();
	const [sort, setSort] = useState<SortOption>("newest");
	const {
		data,
		dataUpdatedAt,
		isPending,
		isError,
		isFetching,
		reload,
		listings: loadedListings,
		fetchNextPage,
		hasNextPage,
		isPlaceholderData,
		isFetchingNextPage,
		isFetchNextPageError,
	} = useListings({ sort, term, place, category, userId, favorites });
	const sortLabels = favorites ? FAVORITES_SORT_LABELS : undefined;
	const favoriteIds = useFavoriteIds();
	const queryClient = useQueryClient();
	// A listing removed from the Favoriten disappears right away, before the list has reloaded
	const listings =
		favorites && favoriteIds
			? loadedListings.filter(({ id }) => favoriteIds.has(id))
			: loadedListings;
	const loadedTotal = data?.pages[0]?.meta.total;
	const total =
		loadedTotal === undefined
			? undefined
			: loadedTotal - (loadedListings.length - listings.length);
	const { isLoggedIn } = useAuth();
	const { data: currentUser } = useCurrentUser({ enabled: isLoggedIn });

	// A new sort or search brings the listings in a different order; keeping the first visible
	// listing in place would jump to where it is now, so that's paused until they're shown
	const [isQueryChanging, setIsQueryChanging] = useState(false);
	// Near the top, the list doesn't keep its listings in place (see maintainVisibleContentPosition)
	const [isAtTop, setIsAtTop] = useState(true);

	const listRef = useRef<FlatList<ListingResponse>>(null);
	// For the map in the header: on the native list, without re-rendering, so it's in time
	const setScrollLocked = useCallback((isLocked: boolean) => {
		listRef.current?.setNativeProps({ scrollEnabled: !isLocked });
	}, []);
	const insets = useSafeAreaInsets();
	const navigation = useNavigation<TabNavigation>();
	// A second tap on the tab scrolls up. The native tabs would do it themselves, but don't find the
	// list. Right away, not in the next frame like React Navigation's useScrollToTop: that frame waits
	// for the re-render after the tap, up to ~0.7 s on Android with a few pages loaded. On iOS the top
	// is above 0 by the status bar inset (contentInsetAdjustmentBehavior).
	useEffect(
		() =>
			navigation.addListener("tabPress", () => {
				if (!navigation.isFocused()) return;
				listRef.current?.scrollToOffset({
					offset: Platform.OS === "ios" ? -insets.top : 0,
					animated: true,
				});
			}),
		[navigation, insets.top],
	);

	const mutedForeground = useThemeColor("--muted-foreground");
	const card = useThemeColor("--card");
	const isOnline = useIsOnline();
	// Re-renders the cards when they get dimmed or undimmed, not only when new data arrives
	const listExtraData = useMemo(
		() => ({ dataUpdatedAt, isPlaceholderData }),
		[dataUpdatedAt, isPlaceholderData],
	);
	const [isRefreshing, setIsRefreshing] = useState(false);
	// While there are more pages, the end of the list keeps a box of the same height for the
	// spinner and the offline or error text: a quick swipe to the end shows it right away, and the
	// list doesn't jump when loading starts, fails or the connection changes. After the last page,
	// the box shrinks smoothly instead of disappearing at once.
	const footerHeight = useSharedValue(hasNextPage ? FOOTER_HEIGHT : 0);
	const footerStyle = useAnimatedStyle(() => ({ minHeight: footerHeight.get() }));

	// A new search comes from the screen; like a new sort, it pauses keeping the position
	const [shownSearch, setShownSearch] = useState({ term, place, category });
	if (
		term !== shownSearch.term ||
		place !== shownSearch.place ||
		category !== shownSearch.category
	) {
		setShownSearch({ term, place, category });
		setIsQueryChanging(true);
	}

	const errorNotice = isOnline && isError && !isFetchNextPageError && (
		<ServerErrorNotice
			message={
				data
					? t("listings.refreshError", { time: formatLoadedAt(dataUpdatedAt) })
					: t("listings.loadError")
			}
		>
			<Button
				variant="outline"
				className="self-start"
				disabled={isFetching}
				onPress={() => void reload()}
			>
				<Text>{t("common.retry")}</Text>
			</Button>
		</ServerErrorNotice>
	);

	useEffect(() => {
		footerHeight.set(
			hasNextPage ? FOOTER_HEIGHT : withTiming(0, { duration: FOOTER_SHRINK_MS }),
		);
	}, [hasNextPage, footerHeight]);

	useEffect(() => {
		if (!isQueryChanging || isPlaceholderData) {
			return;
		}

		// On the next frame, once the new listings are on screen, keeping the position is back on
		const frame = requestAnimationFrame(() => setIsQueryChanging(false));
		return () => cancelAnimationFrame(frame);
	}, [isQueryChanging, isPlaceholderData]);

	function changeSort(newSort: SortOption) {
		setIsQueryChanging(true);
		setSort(newSort);
	}

	// The saved tomatoes, e.g. changed on another device: reloaded with the list and with each new
	// page; logged out, that query doesn't run
	function reloadFavoriteIds() {
		return queryClient.invalidateQueries({ queryKey: FAVORITE_IDS_QUERY_KEY });
	}

	function loadNextPage() {
		void fetchNextPage();
		void reloadFavoriteIds();
	}

	async function refresh() {
		if (!isOnline) {
			return;
		}

		setIsRefreshing(true);
		// The screen's own content above the list (e.g. the profile) reloads along with it
		await Promise.all([reload(), onRefresh?.(), reloadFavoriteIds()]);
		setIsRefreshing(false);
	}

	function loadMore() {
		// While the previous sort's list is still shown, its pages don't belong to the new sort
		if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError && !isPlaceholderData) {
			loadNextPage();
		}
	}

	let footer;
	// While trying again, the spinner shows instead
	if (isFetchNextPageError && !isFetchingNextPage) {
		footer = (
			<>
				<Text variant="muted" className="text-center">
					{t("listings.loadMoreError")}
				</Text>
				<Button variant="outline" onPress={loadNextPage}>
					<Text>{t("common.retry")}</Text>
				</Button>
			</>
		);
	} else if (hasNextPage && !isOnline) {
		// Offline, loading the next page waits (TanStack pauses it) and continues once back online
		footer = (
			<Text variant="muted" className="text-center">
				{t("listings.loadMoreOffline")}
			</Text>
		);
	} else if (hasNextPage) {
		footer = <ActivityIndicator color={mutedForeground} />;
	}

	// Shown by the list only while it has no listings
	let emptyList;
	if (isPending && isOnline) {
		emptyList = <ActivityIndicator size="large" color={mutedForeground} className="py-12" />;
	} else if (data) {
		// Offline or after an error without data, the banner and the error notice explain it
		emptyList = (
			<Text variant="muted" className="px-4 py-12 text-center">
				{emptyText}
			</Text>
		);
	}

	// The list must be the screen's first child: iOS native tabs only find a scroll
	// view along the first children (tab bar minimising, bottom inset, scroll to top).
	// It's also there while nothing has loaded yet, so the header with the carousel
	// stays in place when the offers arrive.
	return (
		<View className="flex-1 bg-background">
			<FlatList
				ref={listRef}
				// On the Angebote tab: keeps the screenshot below the Neu form up to date
				{...(!hasNativeHeader && tabSnapshotScrollProps)}
				className="bg-background"
				contentContainerClassName="gap-3 pb-6"
				contentInsetAdjustmentBehavior="automatic"
				// iOS: lets a second tap on the tab scroll to -insets.top (above 0, see the tabPress listener);
				// React Native would otherwise clamp it to 0, ignoring the automatic status bar inset
				scrollToOverflowEnabled
				data={listings}
				keyExtractor={({ id }) => id}
				extraData={listExtraData}
				onEndReached={loadMore}
				// Loads the next page one screen height before the end (default: half), so a fast swipe
				// rarely reaches the spinner
				onEndReachedThreshold={1}
				// Keeps the listings in place when a notice above them appears or disappears while scrolled down
				// (e.g. the server error notice). Off near the top, where the list stays at the top anyway when
				// something above grows: its autoscrollToTopThreshold scrolled iOS to 0 instead of above the
				// status bar inset, so the heading ended up under the camera
				maintainVisibleContentPosition={
					isQueryChanging || isAtTop ? undefined : { minIndexForVisible: 0 }
				}
				onScroll={(event) =>
					setIsAtTop(event.nativeEvent.contentOffset.y <= AT_TOP_THRESHOLD)
				}
				scrollEventThrottle={16}
				// With the search keyboard open, a tap on a listing opens it right away instead of only
				// closing the keyboard
				keyboardShouldPersistTaps="handled"
				ListHeaderComponent={
					<View
						className={cn(
							"gap-4 px-4 pb-1",
							// iOS adds the status bar and header insets itself (contentInsetAdjustmentBehavior);
							// on Android, a native header already keeps the content below the status bar
							Platform.OS === "android" && !hasNativeHeader
								? "pt-safe-offset-6"
								: "pt-6",
						)}
					>
						<ListScrollLockContext value={setScrollLocked}>
							{header}
						</ListScrollLockContext>
						{title !== undefined && (
							<View className="mt-6 -mb-2 flex-row items-center justify-between">
								<Text variant="h2" className="flex-1 font-heading text-section">
									{title}
								</Text>
								{data && total !== 0 && (
									<SortingMenu
										sort={sort}
										labels={sortLabels}
										onSortChange={changeSort}
										compact
									/>
								)}
							</View>
						)}
						{errorNotice}
						{data && (
							<View
								className={cn(
									"gap-2",
									!countAboveSort && "flex-row items-center justify-between",
								)}
							>
								{total !== undefined && (
									<Text
										variant="muted"
										className={cn(!countAboveSort && "flex-1")}
									>
										{formatCount(total)}
									</Text>
								)}
								<View
									className={cn(
										"flex-row items-center gap-2",
										// Below the count, the menu stays on the right like next to it
										countAboveSort && "self-end",
									)}
								>
									{/* Nothing to sort without listings; the count stays (e.g. "0 Ergebnisse") */}
									{!title && total !== 0 && (
										<SortingMenu
											sort={sort}
											labels={sortLabels}
											onSortChange={changeSort}
										/>
									)}
								</View>
							</View>
						)}
					</View>
				}
				ListEmptyComponent={emptyList}
				ListFooterComponent={
					<Animated.View style={footerStyle} className="justify-center gap-3 px-4">
						{footer}
					</Animated.View>
				}
				// The list's wrapper around the footer: cancels the gap above it (gap-3), so nothing is
				// left once the box has shrunk to 0
				ListFooterComponentStyle={{ marginTop: -LIST_GAP }}
				refreshControl={
					<RefreshControl
						refreshing={isRefreshing}
						onRefresh={refresh}
						tintColor={mutedForeground}
						colors={mutedForeground ? [mutedForeground] : undefined}
						progressBackgroundColor={card}
					/>
				}
				renderItem={({ item }) => {
					// Only in "Meine Angebote" and the Favoriten: the other lists show active offers only
					const unavailable =
						item.status === "deactivated" ||
						getDaysUntil(item.endDate, new Date(dataUpdatedAt)) < 0;
					return (
						<View>
							<Link href={`/listings/${item.id}`} asChild>
								<Pressable
									accessibilityRole="button"
									// The grey photo, in words
									accessibilityLabel={
										unavailable
											? `${item.title}. ${t("listings.unavailable")}`
											: item.title
									}
									accessibilityHint={t("listings.openHint")}
								>
									{({ pressed }) => (
										// Dimmed while the previous sort order is shown and the new one loads (or waits
										// for the connection)
										<View
											className={cn(
												"px-2",
												isPlaceholderData
													? "opacity-50"
													: pressed && "opacity-70",
											)}
										>
											<ListingCard
												title={item.title}
												image={
													item.images[0] &&
													listingImageUrl(item.images[0])
												}
												place={item.place}
												type={item.type}
												category={item.category}
												tags={item.tags}
												createdAt={item.createdAt}
												endDate={item.endDate}
												statusLabel={
													badgeStatuses.includes(item.status)
														? t(`listings.status.${item.status}`)
														: undefined
												}
												unavailable={unavailable}
												now={dataUpdatedAt}
												onPress={() => router.push(`/listings/${item.id}`)}
												favoriteButton={
													// Own listings can't be saved
													isLoggedIn &&
													currentUser &&
													item.owner.id !== currentUser.id && (
														<FavoriteButton
															listingId={item.id}
															className="size-7"
														/>
													)
												}
											/>
										</View>
									)}
								</Pressable>
							</Link>
							{showOwnerActions && (
								<View
									className={cn("px-4 pb-3", isPlaceholderData && "opacity-50")}
								>
									<ListingOwnerActions listing={item} />
								</View>
							)}
						</View>
					);
				}}
			/>
			<OfflineBanner
				header={hasNativeHeader ? "native" : undefined}
				loadedAt={data && dataUpdatedAt}
			/>
		</View>
	);
}

import { getDaysUntil, getDeletionLabel } from "@food-swap/shared/dates";
import { badgeStatuses } from "@food-swap/shared/listing-status";
import type { ListingResponse } from "@food-swap/shared/types";
import { Link, router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { FavoriteButton } from "@/components/FavoriteButton";
import ListingCard from "@/components/ListingCard";
import { ListingOwnerActions } from "@/components/listings/ListingOwnerActions";
import { listingImageUrl } from "@/lib/listing";
import { cn } from "@/lib/utils";

type Props = {
	listing: ListingResponse;
	/** The day the list was loaded ("YYYY-MM-DD"), for the days left */
	today: string;
	/** While the previous sort order is shown and the new one loads (or waits for the connection) */
	dimmed: boolean;
	/**
	 * The logged-in user's own listing: shows when it will be deleted once it has ended, and how many
	 * users saved it as text instead of the Favoriten button
	 */
	isOwner: boolean;
	/** Logged out, the Favoriten button opens the login instead */
	isLoggedIn: boolean;
	/** Shows "Bearbeiten", the status menu and deleting below the card */
	showOwnerActions?: boolean;
};

/**
 * A listing in the `ListingsList`. Its own component instead of inline in `renderItem`, so the
 * React Compiler can skip the card when only the row's position in the list changes.
 */
export function ListingRow({
	listing,
	today,
	dimmed,
	isOwner,
	isLoggedIn,
	showOwnerActions,
}: Props) {
	const { t } = useTranslation();
	const now = new Date(today);
	const daysLeft = getDaysUntil(listing.endDate, now);
	// Only in "Meine Angebote" and the Favoriten: the other lists show active offers only
	const unavailable = listing.status === "deactivated" || daysLeft < 0;

	return (
		<View>
			<Link href={`/listings/${listing.id}`} asChild>
				<Pressable
					accessibilityRole="button"
					// The darkened photo, in words; reserved offers may become available again
					accessibilityLabel={
						unavailable
							? `${listing.title}. ${t("listings.unavailable")}`
							: listing.title
					}
					accessibilityHint={t("listings.openHint")}
				>
					{({ pressed }) => (
						<View
							className={cn("px-2", dimmed ? "opacity-50" : pressed && "opacity-70")}
						>
							<ListingCard
								title={listing.title}
								image={listing.images[0] && listingImageUrl(listing.images[0])}
								place={listing.place}
								distance={listing.distance}
								type={listing.type}
								category={listing.category}
								tags={listing.tags}
								createdAt={listing.createdAt}
								endDate={listing.endDate}
								statusLabel={
									badgeStatuses.includes(listing.status)
										? t(`listings.status.${listing.status}`)
										: undefined
								}
								dimPhoto={unavailable || listing.status === "reserved"}
								daysLeft={daysLeft}
								deletionLabel={
									isOwner ? getDeletionLabel(listing.endDate, now) : null
								}
								onPress={() => router.push(`/listings/${listing.id}`)}
								favoriteButton={
									isOwner ? undefined : (
										<FavoriteButton
											listingId={listing.id}
											count={listing.favoriteCount}
											isLoggedIn={isLoggedIn}
										/>
									)
								}
								favoriteCount={isOwner ? listing.favoriteCount : undefined}
							/>
						</View>
					)}
				</Pressable>
			</Link>
			{showOwnerActions && (
				<View className={cn("px-4 pb-3", dimmed && "opacity-50")}>
					<ListingOwnerActions listing={listing} />
				</View>
			)}
		</View>
	);
}

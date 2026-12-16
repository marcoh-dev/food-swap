"use client";

import { formatListingCount } from "@food-swap/shared/listing-count";

import { useFavoriteIds } from "@/lib/favoriteQueries";

/** "16 Angebote" above the Favoriten; removed cards count down right away, like in the app. */
export function FavoritesCount({ total, listingIds }: { total: number; listingIds: string[] }) {
	const favoriteIds = useFavoriteIds();
	const removed = favoriteIds ? listingIds.filter((id) => !favoriteIds.has(id)).length : 0;

	return <p>{formatListingCount(total - removed)}</p>;
}

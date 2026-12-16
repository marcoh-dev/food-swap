"use client";

import type { ReactNode } from "react";

import { useFavoriteIds } from "@/lib/favoriteQueries";

/** A card on the Favoriten page; it disappears as soon as the listing is removed. */
export function FavoriteListItem({
	listingId,
	children,
}: {
	listingId: string;
	children: ReactNode;
}) {
	const favoriteIds = useFavoriteIds();

	if (favoriteIds && !favoriteIds.has(listingId)) return null;

	return <li>{children}</li>;
}

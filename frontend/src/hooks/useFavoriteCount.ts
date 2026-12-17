import type { ServerToClientEvents } from "@food-swap/shared/types";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { favoriteIdsQueryKey } from "@/lib/favoriteCache";
import { useFavoriteIds } from "@/lib/favoriteQueries";
import { socket } from "@/socket";
import { useChatStore } from "@/store/chat.store";

/**
 * How many users saved a listing: the number the page was loaded with, then live. Until the server
 * sends the new number, it adds or subtracts the user's own click.
 */
export function useFavoriteCount(listingId: string, loadedCount: number) {
	const queryClient = useQueryClient();
	const userId = useChatStore((state) => state.userId);
	// Undefined while logged out or until the saved IDs are loaded
	const isFavorite = useFavoriteIds()?.has(listingId);
	// The newest number from the server, and whether it already counts the user
	const [latest, setLatest] = useState({ loadedCount, count: loadedCount, isFavorite });

	if (latest.loadedCount !== loadedCount) {
		setLatest({ loadedCount, count: loadedCount, isFavorite });
	} else if (latest.isFavorite === undefined && isFavorite !== undefined) {
		setLatest({ ...latest, isFavorite });
	}

	useEffect(() => {
		const onCountChanged: ServerToClientEvents["favoriteCountChanged"] = (event) => {
			if (event.listingId !== listingId) return;
			// From the cache: a change of the tomato just before this event isn't rendered yet
			const ids = queryClient.getQueryData<string[]>(favoriteIdsQueryKey(userId));
			setLatest((previous) => ({
				...previous,
				count: event.favoriteCount,
				isFavorite: ids?.includes(listingId),
			}));
		};
		socket.on("favoriteCountChanged", onCountChanged);
		return () => {
			socket.off("favoriteCountChanged", onCountChanged);
		};
	}, [listingId, queryClient, userId]);

	const ownChange =
		isFavorite === undefined || latest.isFavorite === undefined
			? 0
			: Number(isFavorite) - Number(latest.isFavorite);
	return Math.max(0, latest.count + ownChange);
}

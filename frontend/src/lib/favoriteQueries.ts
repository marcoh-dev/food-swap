import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import {
	addFavoriteAction,
	getFavoriteIdsAction,
	removeFavoriteAction,
} from "@/app/favorites/actions";
import { showToast } from "@/components/shared/Toast";
import { fromAction } from "@/lib/fromAction";
import { useChatStore } from "@/store/chat.store";

/** The IDs of the user's Favoriten, to show the tomato as saved on every page. */
export const FAVORITE_IDS_QUERY_KEY = ["favorites", "ids"];

/** The IDs of the user's Favoriten; undefined while logged out or not loaded yet. */
export function useFavoriteIds() {
	const isLoggedIn = useChatStore((state) => state.userId !== null);
	const { data } = useQuery({
		queryKey: FAVORITE_IDS_QUERY_KEY,
		queryFn: () => fromAction(getFavoriteIdsAction()),
		enabled: isLoggedIn,
		// Reload with every page, so changes from other devices show up
		staleTime: 0,
	});
	return useMemo(() => (data ? new Set(data) : undefined), [data]);
}

type Toggle = {
	listingId: string;
	/** Whether the listing is a favourite now, before the click. */
	isFavorite: boolean;
};

/**
 * Adds a listing to the Favoriten or removes it. The tomato changes right away; if the request
 * fails, it changes back and a toast says so.
 */
export function useToggleFavorite() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ listingId, isFavorite }: Toggle) =>
			fromAction(isFavorite ? removeFavoriteAction(listingId) : addFavoriteAction(listingId)),
		onMutate: async ({ listingId, isFavorite }) => {
			// A reload still on its way would bring back the IDs from before the click
			await queryClient.cancelQueries({ queryKey: FAVORITE_IDS_QUERY_KEY });
			queryClient.setQueryData<string[]>(FAVORITE_IDS_QUERY_KEY, (ids = []) =>
				isFavorite ? ids.filter((id) => id !== listingId) : [...ids, listingId],
			);
		},
		onError: (_error, { listingId, isFavorite }) => {
			// Only this listing changes back, so quick clicks on other listings stay
			queryClient.setQueryData<string[]>(FAVORITE_IDS_QUERY_KEY, (ids = []) =>
				isFavorite ? [...ids, listingId] : ids.filter((id) => id !== listingId),
			);
			showToast(isFavorite ? "favorite-remove-error" : "favorite-add-error");
		},
	});
}

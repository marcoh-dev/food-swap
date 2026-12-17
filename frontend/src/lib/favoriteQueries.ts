import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useMemo } from "react";

import {
	addFavoriteAction,
	getFavoriteIdsAction,
	removeFavoriteAction,
} from "@/app/favorites/actions";
import { showToast } from "@/components/shared/Toast";
import {
	favoriteIdsQueryKey,
	setFavorite,
	type Toggle,
	TOGGLE_FAVORITE_MUTATION_KEY,
} from "@/lib/favoriteCache";
import { fromAction } from "@/lib/fromAction";
import { useChatStore } from "@/store/chat.store";

/** The IDs of the user's Favoriten; undefined while logged out or not loaded yet. */
export function useFavoriteIds() {
	const userId = useChatStore((state) => state.userId);
	const { data } = useQuery({
		queryKey: favoriteIdsQueryKey(userId),
		queryFn: () => fromAction(getFavoriteIdsAction()),
		enabled: userId !== null,
		// Reload with every page, so changes from other devices show up
		staleTime: 0,
	});
	return useMemo(() => (data ? new Set(data) : undefined), [data]);
}

/**
 * Adds a listing to the Favoriten or removes it. The tomato changes right away; if the request
 * fails, it changes back and a toast says so. Afterwards the page loads again, for the number of
 * saves and the pagination of the Favoriten.
 */
export function useToggleFavorite() {
	const queryClient = useQueryClient();
	const router = useRouter();
	const userId = useChatStore((state) => state.userId);

	return useMutation({
		mutationKey: TOGGLE_FAVORITE_MUTATION_KEY,
		mutationFn: ({ listingId, isFavorite }: Toggle) =>
			fromAction(isFavorite ? removeFavoriteAction(listingId) : addFavoriteAction(listingId)),
		onMutate: async ({ listingId, isFavorite }) => {
			// A reload still on its way would bring back the IDs from before the click
			await queryClient.cancelQueries({ queryKey: favoriteIdsQueryKey(userId) });
			setFavorite(queryClient, userId, listingId, !isFavorite);
		},
		// Here and not in mutate(), so it also runs after the removed card is gone
		onSuccess: () => router.refresh(),
		onError: (_error, { listingId, isFavorite }) => {
			// Only this listing changes back, so quick clicks on other listings stay
			setFavorite(queryClient, userId, listingId, isFavorite);
			showToast(isFavorite ? "favorite-remove-error" : "favorite-add-error");
		},
	});
}

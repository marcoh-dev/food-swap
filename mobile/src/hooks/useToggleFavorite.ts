import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
	addFavorite,
	FAVORITE_IDS_QUERY_KEY,
	FAVORITES_LIST_QUERY_KEY,
	removeFavorite,
	TOGGLE_FAVORITE_MUTATION_KEY,
} from "@/api/favorites";
import { setFavorite, updateFavoriteCount } from "@/lib/favoriteCache";
import { showToast } from "@/lib/toast";

export type Toggle = {
	listingId: string;
	/** Whether the listing is a favourite now, before the tap. */
	isFavorite: boolean;
};

/**
 * Adds a listing to the Favoriten or removes it. The tomato and the number of saves change right
 * away; if the request fails, they change back and a toast says so.
 */
export function useToggleFavorite() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationKey: TOGGLE_FAVORITE_MUTATION_KEY,
		mutationFn: ({ listingId, isFavorite }: Toggle) =>
			isFavorite ? removeFavorite(listingId) : addFavorite(listingId),
		onMutate: async ({ listingId, isFavorite }) => {
			// A reload still on its way would bring back the IDs from before the tap
			await queryClient.cancelQueries({ queryKey: FAVORITE_IDS_QUERY_KEY });
			setFavorite(queryClient, listingId, !isFavorite);
			updateFavoriteCount(queryClient, listingId, (count) => count + (isFavorite ? -1 : 1));
		},
		onError: (_error, { listingId, isFavorite }) => {
			// Only this listing changes back, so quick taps on other listings stay
			setFavorite(queryClient, listingId, isFavorite);
			updateFavoriteCount(queryClient, listingId, (count) => count + (isFavorite ? 1 : -1));
			showToast(isFavorite ? "favorite-remove-error" : "favorite-add-error");
		},
		onSettled: () => {
			void queryClient.invalidateQueries({ queryKey: FAVORITES_LIST_QUERY_KEY });
		},
	});
}

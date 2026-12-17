import type { ServerToClientEvents } from "@food-swap/shared/types";
import type { QueryClient } from "@tanstack/react-query";

/**
 * The IDs of the user's Favoriten, to show the tomato as saved on every page. Per user, so the
 * next user in this tab never sees them.
 */
export function favoriteIdsQueryKey(userId: string | null) {
	return ["favorites", "ids", userId];
}

/** For checking whether a click on a tomato is still being saved. */
export const TOGGLE_FAVORITE_MUTATION_KEY = ["favorites", "toggle"];

export type Toggle = {
	listingId: string;
	/** Whether the listing is a favourite now, before the click. */
	isFavorite: boolean;
};

/** Adds a listing to the loaded IDs of the Favoriten or removes it, which changes its tomato. */
export function setFavorite(
	queryClient: QueryClient,
	userId: string | null,
	listingId: string,
	isFavorite: boolean,
) {
	queryClient.setQueryData<string[]>(favoriteIdsQueryKey(userId), (ids = []) => {
		const others = ids.filter((id) => id !== listingId);
		return isFavorite ? [...others, listingId] : others;
	});
}

/**
 * Takes over a change from another tab or device. The event also comes back to the tab that
 * changed it: while a click on this listing is still being saved, the tomato already shows the
 * newest state, so an earlier click's event mustn't change it back.
 */
export function applyFavoriteChange(
	queryClient: QueryClient,
	userId: string,
	{ listingId, isFavorite }: Parameters<ServerToClientEvents["favoriteChanged"]>[0],
) {
	const isSaving = queryClient.isMutating({
		mutationKey: TOGGLE_FAVORITE_MUTATION_KEY,
		predicate: ({ state }) => (state.variables as Toggle | undefined)?.listingId === listingId,
	});
	if (!isSaving) setFavorite(queryClient, userId, listingId, isFavorite);
}

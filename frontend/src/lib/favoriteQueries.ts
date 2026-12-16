import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useMemo } from "react";

import {
	addFavoriteAction,
	getFavoriteIdsAction,
	removeFavoriteAction,
} from "@/app/favorites/actions";
import { showToast } from "@/components/shared/Toast";
import { fromAction } from "@/lib/fromAction";
import { useChatStore } from "@/store/chat.store";

/**
 * The IDs of the user's Favoriten, to show the tomato as saved on every page. Per user, so the
 * next user in this tab never sees them.
 */
export function favoriteIdsQueryKey(userId: string | null) {
	return ["favorites", "ids", userId];
}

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

type Toggle = {
	listingId: string;
	/** Whether the listing is a favourite now, before the click. */
	isFavorite: boolean;
};

/**
 * Adds a listing to the Favoriten or removes it. The tomato changes right away; if the request
 * fails, it changes back and a toast says so. With `refreshOnRemove`, the page loads again after
 * removing, so the pagination and the next cards catch up.
 */
export function useToggleFavorite({ refreshOnRemove = false } = {}) {
	const queryClient = useQueryClient();
	const router = useRouter();
	const queryKey = favoriteIdsQueryKey(useChatStore((state) => state.userId));

	return useMutation({
		mutationFn: ({ listingId, isFavorite }: Toggle) =>
			fromAction(isFavorite ? removeFavoriteAction(listingId) : addFavoriteAction(listingId)),
		onMutate: async ({ listingId, isFavorite }) => {
			// A reload still on its way would bring back the IDs from before the click
			await queryClient.cancelQueries({ queryKey });
			queryClient.setQueryData<string[]>(queryKey, (ids = []) =>
				isFavorite ? ids.filter((id) => id !== listingId) : [...ids, listingId],
			);
		},
		// Here and not in mutate(), so it also runs after the removed card is gone
		onSuccess: (_data, { isFavorite }) => {
			if (isFavorite && refreshOnRemove) router.refresh();
		},
		onError: (_error, { listingId, isFavorite }) => {
			// Only this listing changes back, so quick clicks on other listings stay
			queryClient.setQueryData<string[]>(queryKey, (ids = []) =>
				isFavorite ? [...ids, listingId] : ids.filter((id) => id !== listingId),
			);
			showToast(isFavorite ? "favorite-remove-error" : "favorite-add-error");
		},
	});
}

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { FAVORITE_IDS_QUERY_KEY, fetchFavoriteIds } from "@/api/favorites";
import { useAuth } from "@/components/AuthProvider";

/** The IDs of the user's Favoriten; undefined while logged out or not loaded yet. */
export function useFavoriteIds() {
	const { isLoggedIn } = useAuth();
	const { data } = useQuery({
		queryKey: FAVORITE_IDS_QUERY_KEY,
		queryFn: ({ signal }) => fetchFavoriteIds(signal),
		enabled: isLoggedIn,
	});
	return useMemo(() => (data ? new Set(data) : undefined), [data]);
}

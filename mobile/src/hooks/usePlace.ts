import { skipToken, useQuery } from "@tanstack/react-query";

import { fetchPlace, PLACES_QUERY_KEY } from "@/api/places";

/**
 * The place with the given slug; nothing is loaded without one. Places don't change, so it's
 * loaded once.
 */
export function usePlace(slug: string | undefined) {
	return useQuery({
		queryKey: [...PLACES_QUERY_KEY, "slug", slug],
		queryFn: slug ? ({ signal }) => fetchPlace(slug, signal) : skipToken,
		staleTime: Infinity,
	});
}

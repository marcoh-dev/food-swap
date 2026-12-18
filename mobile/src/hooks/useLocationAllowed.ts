import { useQuery } from "@tanstack/react-query";

import { locationAllowed } from "@/lib/locationPermission";

const LOCATION_ALLOWED_QUERY_KEY = ["location", "allowed"];

/**
 * Whether location is allowed (undefined while loading), checked again each time the app
 * comes back to the foreground, e.g. from the system settings.
 */
export function useLocationAllowed() {
	const { data: allowed, refetch } = useQuery({
		queryKey: LOCATION_ALLOWED_QUERY_KEY,
		queryFn: locationAllowed,
		// The user can change it outside the app at any time
		staleTime: 0,
	});

	return { allowed, refresh: refetch };
}

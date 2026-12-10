import { useQuery } from "@tanstack/react-query";
import { useColorScheme } from "react-native";

import { customizeMapStyle, fetchMapStyle, MAP_STYLE_URLS, type MapScheme } from "@/lib/mapStyle";

/**
 * The map's style for the light or dark theme, changed for FoodSwap; undefined while it loads.
 * `isUnavailable`: it couldn't be loaded, or the app is offline before it was loaded (then it
 * loads once back online). Only loads when `enabled`, i.e. after the user agreed (useMapConsent).
 */
export function useMapStyle(enabled: boolean) {
	const scheme: MapScheme = useColorScheme() === "dark" ? "dark" : "light";

	const { data, isError, fetchStatus } = useQuery({
		queryKey: ["mapStyle", scheme],
		queryFn: ({ signal }) => fetchMapStyle(MAP_STYLE_URLS[scheme], signal),
		// A style changes rarely; loaded once per app start
		staleTime: Infinity,
		enabled,
	});

	return {
		style: data && customizeMapStyle(data, scheme === "dark"),
		isUnavailable: !data && (isError || fetchStatus === "paused"),
	};
}

import { useQuery, useQueryClient } from "@tanstack/react-query";

import {
	readThemePreference,
	setThemePreference,
	type ThemePreference,
} from "@/lib/themePreference";

const THEME_PREFERENCE_QUERY_KEY = ["themePreference"];

/**
 * The theme choice (System, Light or Dark) and a function to change it. Changing it applies it
 * right away and remembers it; every component that uses the hook shows the new choice.
 */
export function useThemePreference() {
	const queryClient = useQueryClient();
	const { data: preference } = useQuery({
		queryKey: THEME_PREFERENCE_QUERY_KEY,
		queryFn: readThemePreference,
		initialData: readThemePreference,
		staleTime: Infinity,
	});

	function setPreference(next: ThemePreference) {
		queryClient.setQueryData(THEME_PREFERENCE_QUERY_KEY, next);
		setThemePreference(next);
	}

	return { preference, setPreference };
}

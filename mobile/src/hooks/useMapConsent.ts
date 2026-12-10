import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery, useQueryClient } from "@tanstack/react-query";

// Not secret, so AsyncStorage is enough
const MAP_CONSENT_KEY = "map_consent";
const MAP_CONSENT_QUERY_KEY = ["mapConsent"];

async function readMapConsent() {
	try {
		return (await AsyncStorage.getItem(MAP_CONSENT_KEY)) === "true";
	} catch (error) {
		console.warn("The map consent could not be read.", error);
		return false;
	}
}

/**
 * Whether the user agreed to load the map from OpenFreeMap (undefined while it's read); the map
 * sends their IP address there, so it only loads after "Karte laden". Agreeing is remembered.
 */
export function useMapConsent() {
	const queryClient = useQueryClient();
	const { data: hasAgreed } = useQuery({
		queryKey: MAP_CONSENT_QUERY_KEY,
		queryFn: readMapConsent,
		staleTime: Infinity,
	});

	function agree() {
		queryClient.setQueryData(MAP_CONSENT_QUERY_KEY, true);
		// If saving fails, the map still loads now and asks again at the next start
		AsyncStorage.setItem(MAP_CONSENT_KEY, "true").catch((error: unknown) => {
			console.warn("The map consent could not be saved.", error);
		});
	}

	return { hasAgreed, agree };
}

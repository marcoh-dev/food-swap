import { isRunningInExpoGo } from "expo";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Text } from "@/components/ui/text";

/**
 * The map, or a note in Expo Go: Expo Go lacks MapLibre's native code, and MapLibre fails as soon
 * as it's imported there. So ListingsMap is only loaded outside Expo Go.
 */
export function MapSection() {
	const { t } = useTranslation();
	if (isRunningInExpoGo()) {
		return (
			<View className="items-center rounded-xl border border-border bg-muted p-6">
				<Text variant="muted" className="text-center">
					{t("listings.map.expoGo")}
				</Text>
			</View>
		);
	}

	const { ListingsMap } = loadListingsMap();
	return <ListingsMap />;
}

// Only loaded when needed, not imported at the top: an import would load MapLibre in Expo Go too
function loadListingsMap(): typeof import("@/components/listings/ListingsMap") {
	// eslint-disable-next-line @typescript-eslint/no-require-imports
	return require("@/components/listings/ListingsMap");
}

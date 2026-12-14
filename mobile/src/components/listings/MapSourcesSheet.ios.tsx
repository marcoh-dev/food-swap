import { t } from "@food-swap/shared/i18n";
import type { ReactNode } from "react";
import { ActionSheetIOS, Linking } from "react-native";

import { MAP_SOURCES } from "@/lib/mapStyle";

type Props = {
	/** The button that opens the sheet, given the function that opens it. */
	children: (open: () => void) => ReactNode;
};

/** The map's sources in the native action sheet, like MapLibre's "i"; a tap opens the page. */
export function MapSourcesSheet({ children }: Props) {
	function open() {
		ActionSheetIOS.showActionSheetWithOptions(
			{
				title: t("listings.map.sources"),
				options: [...MAP_SOURCES.map(({ label }) => label), t("common.cancel")],
				cancelButtonIndex: MAP_SOURCES.length,
			},
			(index) => {
				const chosen = MAP_SOURCES[index];
				if (chosen) void Linking.openURL(chosen.url);
			},
		);
	}

	return children(open);
}

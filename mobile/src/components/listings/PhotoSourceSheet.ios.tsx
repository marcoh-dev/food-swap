import { t } from "@food-swap/shared/i18n";
import type { ReactNode } from "react";
import { ActionSheetIOS } from "react-native";

import { PHOTO_SOURCES, type PhotoSource } from "@/lib/photos";

type Props = {
	onSelect: (source: PhotoSource) => void;
	/** The button that opens the sheet, given the function that opens it. */
	children: (open: () => void) => ReactNode;
};

/** Asks where a new photo comes from, in the native action sheet. */
export function PhotoSourceSheet({ onSelect, children }: Props) {
	function open() {
		ActionSheetIOS.showActionSheetWithOptions(
			{
				options: [...PHOTO_SOURCES.map(({ label }) => label), t("common.cancel")],
				cancelButtonIndex: PHOTO_SOURCES.length,
			},
			(index) => {
				const chosen = PHOTO_SOURCES[index];
				if (chosen) onSelect(chosen.source);
			},
		);
	}

	return children(open);
}

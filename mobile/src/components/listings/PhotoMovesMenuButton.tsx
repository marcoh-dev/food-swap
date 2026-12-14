import type { PhotoMove } from "@food-swap/shared/photo-moves";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";
import { Pressable, type PressableProps } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

/** The arrow next to each move in the menu. */
export const MOVE_ICONS = {
	forward: { ios: "arrow.left", android: "arrow_back" },
	backward: { ios: "arrow.right", android: "arrow_forward" },
} as const satisfies Record<PhotoMove, { ios: string; android: string }>;

type Props = PressableProps & {
	/** Counted from 0 */
	index: number;
};

/** The "⋯" on a photo that opens its moves, the same on iOS and Android. */
export function PhotoMovesMenuButton({ index, ...props }: Props) {
	const { t } = useTranslation();
	const overlayForeground = useThemeColor("--overlay-foreground");

	return (
		<Pressable
			// The dropdown trigger passes onPress and a ref here, so the menu opens
			{...props}
			className="rounded-full bg-overlay p-1"
			accessibilityRole="button"
			accessibilityLabel={t("listings.photos.move", { index: index + 1 })}
			hitSlop={8}
		>
			<SymbolView
				name={{ ios: "ellipsis", android: "more_horiz" }}
				tintColor={overlayForeground}
				size={14}
			/>
		</Pressable>
	);
}

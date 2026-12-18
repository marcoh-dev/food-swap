import { SORT_LABELS, sortOptions } from "@food-swap/shared/sorting";
import type { SortOption } from "@food-swap/shared/types";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { Button, type ButtonProps } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useThemeColor } from "@/hooks/useThemeColor";
import { cn } from "@/lib/utils";

/** The options of a list without a place; a search with a place also offers "Entfernung". */
export const SORT_OPTIONS = sortOptions(false);

type Props = ButtonProps & {
	sort: SortOption;
	/** Only the symbol, without the text (e.g. in the row of a heading) */
	compact?: boolean;
	/** The options' names; the Favoriten call "newest" "Zuletzt gemerkt" */
	labels?: Record<SortOption, string>;
};

/** The button that opens the sorting menu, the same on iOS and Android. */
export function SortingMenuButton({
	sort,
	compact,
	labels = SORT_LABELS,
	className,
	...props
}: Props) {
	const { t } = useTranslation();
	const foreground = useThemeColor("--foreground");
	return (
		<Button
			// The dropdown trigger passes onPress and a ref here, so the menu opens
			{...props}
			variant={compact ? "ghost" : "outline"}
			size={compact ? "icon" : "default"}
			className={cn(!compact && "dark:bg-card-button", className)}
			accessibilityLabel={t("listings.sortLabel", { sort: labels[sort] })}
		>
			{!compact && <Text>{labels[sort]}</Text>}
			<SymbolView
				name={{ ios: "arrow.up.arrow.down", android: "swap_vert" }}
				size={compact ? 24 : 16}
				weight="light"
				tintColor={foreground}
			/>
		</Button>
	);
}
